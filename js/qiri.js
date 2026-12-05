/* Qiriri — kandilari me rërë: ndezja me qiri-ndezës, flaka e gjallë, drita mbi dyll, shkrirja dhe shuarja pas 24 orësh.
   Të dhënat janë ato të app.js (fs.candles.<pid> = [{ for, at, kind }]); qirinjtë e shuar mbahen 12 orë te
   fs.candlesOut.<pid> që të ndizen përsëri. Një canvas i vetëm vizaton flakët, dritën, shkëndijat dhe tymin;
   DOM-i mban vetëm trupat e qirinjve, kandilarin dhe formën. Animacioni ndalet kur faqja nuk shihet. */
(() => {
  "use strict";
  const MS = 24 * 3600e3, OUT_KEEP = 12 * 3600e3, OUT_MAX = 6, PER_TIER = 12;
  const ROOT = document.documentElement;
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem("fs." + k)); return v == null ? d : v; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem("fs." + k, JSON.stringify(v)); } catch (e) { /* */ } };
  const reduced = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  const isLite = () => ROOT.classList.contains("lite");
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const KIND = (k) => (k === "fjetur" ? "fjetur" : "gjalle");

  // zhurmë e butë me disa oktava: dridhja e flakës nuk përsëritet kurrë njësoj
  const PN = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) PN[i] = Math.random();
  const vn = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), a = PN[i & 1023]; return a + (PN[(i + 1) & 1023] - a) * u; };
  const fbm = (x) => (vn(x) * 0.5 + vn(x * 2.07 + 19.3) * 0.3 + vn(x * 4.13 + 47.1) * 0.2) * 2 - 1;

  /* ---------- qirinjtë e shuar ---------- */
  function outList(pid) {
    const now = Date.now(), l = get("candlesOut." + pid, []);
    return (Array.isArray(l) ? l : []).filter((c) => c && +c.at > 0 && now - (+c.out || +c.at + MS) < OUT_KEEP)
      .sort((a, b) => (+b.out || 0) - (+a.out || 0)).slice(0, OUT_MAX);
  }
  function spent(list, pid) {
    if (!Array.isArray(list) || !list.length || !pid) return;
    const l = outList(pid);
    list.forEach((c) => { if (c && +c.at > 0 && !l.some((x) => x.at === +c.at)) l.unshift({ for: String(c.for || ""), at: +c.at, kind: KIND(c.kind), out: +c.at + MS }); });
    put("candlesOut." + pid, l.sort((a, b) => b.out - a.out).slice(0, OUT_MAX));
  }

  const namesOf = (c) => String((c && c.for) || "").split(/\s*,\s*/).map((x) => x.trim()).filter(Boolean);
  const label = (c) => (c.for ? c.for : c.kind === "fjetur" ? "Për të gjithë të fjeturit" : "Për të gjithë");
  function leftText(c) {
    const ms = Math.max(0, MS - (Date.now() - c.at));
    const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
    return h > 0 ? `edhe ${h} orë e ${m} min` : `edhe ${Math.max(1, m)} min`;
  }
  const burnOf = (c) => clamp((Date.now() - c.at) / MS, 0, 1);
  const prayHref = (k) => (k === "fjetur" ? "#/kendi-lutjes/pershpirtja" : "#/kendi-lutjes/paraklisi-vogel");
  const prayName = (k) => (k === "fjetur" ? "Shërbesa e Përshpirtjes" : "Paraklisi i Vogël");

  let S = null;   // gjendja e faqes së hapur

  /* ---------- pamja ---------- */
  function sizes(n, tiers) {
    const one = tiers === 1 && n === 1;
    let h = one ? 236 : n <= 3 ? 172 : n <= 6 ? 146 : 122;
    if (tiers === 2) h = Math.round(h * (one ? 1 : 0.8));
    const w = clamp(Math.round(h / 8.6), 12, 28);
    return { h, w, gap: n <= 1 ? 0 : clamp(Math.floor((300 - n * (w + 8)) / (n - 1)), 4, 30) };
  }
  function seedRnd(at) { const s = Math.floor(at / 1000) % 100000; return (k) => (Math.sin(s * 9301 + k * 49297) + 1) / 2 % 1; }
  function candleEl(c, sz, cls) {
    const burn = c.ghost ? 0 : cls.includes("spent") ? 1 : burnOf(c), r = seedRnd(c.at || 1);
    const nd = c.ghost || cls.includes("unlit") ? 0 : 1 + Math.floor(burn * 6);
    const drips = Array.from({ length: nd }, (_, k) => `<i class="qr-drip ${r(k) < 0.5 ? "l" : "r"}" style="--len:${(5 + r(k + 9) * (8 + burn * 46)).toFixed(0)}px;--y:${(r(k + 17) * 3).toFixed(1)}px"></i>`).join("");
    const who = c.ghost ? "Ndiz qirin" : label(c);
    return `<button type="button" class="qr-c ${cls}${c.kind === "fjetur" ? " dead" : ""}" data-at="${c.ghost ? "ghost" : c.at}" style="--h:${sz.h}px;--w:${sz.w}px;--burn:${burn.toFixed(4)}" aria-label="${S.H.esc(who)}">
      <span class="qr-body"><span class="qr-wax"></span>${drips}<i class="qr-drop"></i></span></button>`;
  }
  // qirinjtë që mbaruan së djeguri kalojnë te të shuarit para se app.js t'i heqë nga lista
  function captureSpent() {
    const all = S.H.store.get("candles." + S.pid, []), now = Date.now();
    if (Array.isArray(all)) spent(all.filter((c) => c && +c.at > 0 && now - c.at >= MS), S.pid);
  }
  function stageHTML() {
    const { H } = S, now = Date.now();
    captureSpent();
    const live = H.list().slice().sort((a, b) => a.at - b.at);
    const out = outList(H.pid).filter((o) => !live.some((c) => c.at === o.at)).sort((a, b) => a.out - b.out);
    S.live = live; S.out = out;
    const rows = { gjalle: [], fjetur: [] };
    live.forEach((c) => rows[KIND(c.kind)].push({ c, cls: S.pending && S.pending.has(c.at) ? "unlit new" : "lit" }));
    out.forEach((c) => rows[KIND(c.kind)].push({ c, cls: "spent" }));
    S.ghost = !live.length && !out.length;
    if (S.ghost) rows[KIND(H.kind())].push({ c: { ghost: true, at: now, kind: KIND(H.kind()) }, cls: "unlit ghost" });
    const tiers = ["gjalle", "fjetur"].filter((k) => rows[k].length);
    return tiers.map((k) => {
      const list = rows[k].slice(-PER_TIER), sz = sizes(list.length, tiers.length);
      const rw = list.length * (sz.w + 8) + Math.max(0, list.length - 1) * sz.gap + 56;
      const quiet = list.every((x) => x.cls === "spent") ? " quiet" : "";
      return `<div class="qr-tier ${k === "fjetur" ? "dead" : "live"}${quiet}" style="--gap:${sz.gap}px;--fl:${Math.round(sz.w * 2.1 + 20)}px;--rw:${Math.max(190, rw)}px">
        <div class="qr-row">${list.map((x) => candleEl(x.c, sz, x.cls)).join("")}</div>
        <div class="qr-tray"><span>${k === "fjetur" ? "Për të fjeturit" : "Për të gjallët"}</span></div></div>`;
    }).join("");
  }
  function listHTML() {
    const { H } = S;
    const live = H.list();
    return live.map((c) => `
      <li data-at="${c.at}"${c.kind === "fjetur" ? ' class="dead"' : ""}>
        <span class="qr-mf" aria-hidden="true"><i></i></span>
        <button type="button" class="qr-li-main" data-open="${c.at}">
          <span class="qr-li-for">${c.kind === "fjetur" ? "✝ " : ""}${H.esc(label(c))}</span>
          <span class="qr-li-bar"><i style="transform:scaleX(${(1 - burnOf(c)).toFixed(4)})"></i></span>
          <span class="qr-li-left">${leftText(c)}</span>
        </button>
        <button type="button" class="icon-btn small" data-add="${c.at}" aria-label="Shto emra">${H.icon("plus")}</button>
        <a class="icon-btn small" href="${prayHref(c.kind)}" aria-label="Lutu">${H.icon("cross")}</a>
      </li>`).join("");
  }

  function render(box, H) {
    stop();
    const kind = KIND(H.kind());
    S = { H, box, pid: H.pid, flames: new Map(), parts: [], smokes: [], pending: new Set(), running: false, visible: true, raf: 0, last: 0,
      lean: 0, leanV: 0, tilt: null, timers: [], offs: [], taper: null, target: null, sheet: null };
    box.innerHTML = `
      <section class="qr">
        <div class="qr-stage" id="qrStage">
          <div class="qr-amb" aria-hidden="true"></div>
          <div class="qr-tiers"></div>
          <div class="qr-taper" aria-hidden="true"><i></i></div>
          <canvas class="qr-cv" aria-hidden="true"></canvas>
          <p class="qr-hint" aria-live="polite"></p>
        </div>
        <form class="qr-form" id="qrForm" autocomplete="off">
          <div class="qr-kind" role="radiogroup">
            <button type="button" role="radio" data-k="gjalle" aria-checked="${kind === "gjalle"}">Për të gjallët</button>
            <button type="button" role="radio" data-k="fjetur" aria-checked="${kind === "fjetur"}">Për të fjeturit</button>
          </div>
          <label for="qrFor">${kind === "fjetur" ? "Për prehjen e kujt?" : "Për kë lutesh?"}</label>
          <textarea id="qrFor" rows="3" maxlength="4000" enterkeyhint="enter" placeholder="${kind === "fjetur" ? "Gjyshi Kristo\nNëna Maria…" : "Nëna ime\nGjergji…"}">${H.esc(H.store.get("candleDraft." + H.pid, ""))}</textarea>
          <button class="btn primary qr-go" type="submit">${H.icon("candle")}<span>Ndiz qirin</span></button>
          <p class="qr-note">Digjet 24 orë.</p>
        </form>
        <ul class="qr-list"></ul>
      </section>`;
    S.stage = box.querySelector(".qr-stage");
    S.tiers = box.querySelector(".qr-tiers");
    S.cv = box.querySelector(".qr-cv");
    S.ctx = S.cv.getContext("2d");
    S.amb = box.querySelector(".qr-amb");
    S.hint = box.querySelector(".qr-hint");
    S.taperEl = box.querySelector(".qr-taper");
    S.listEl = box.querySelector(".qr-list");
    S.draft = box.querySelector("#qrFor");
    buildStage();
    renderList();
    wire();
    return true;
  }

  function buildStage() {
    S.tiers.innerHTML = stageHTML();
    const keep = S.flames;
    S.flames = new Map();
    S.tiers.querySelectorAll(".qr-c").forEach((el) => {
      const key = el.dataset.at, old = keep.get(key), dead = el.classList.contains("dead");
      const st = el.classList.contains("lit") ? "lit" : el.classList.contains("spent") ? "out" : "unlit";
      const f = old && (old.st === st || (old.st === "ign" && st === "lit")) ? old
        : { st, k: st === "lit" ? 1 : 0, t0: 0, seed: (+key % 997) / 7 || Math.random() * 99, catchK: 0, ember: 0, bloom: 1 };
      f.el = el; f.body = el.querySelector(".qr-body"); f.dead = dead; f.key = key;
      S.flames.set(key, f);
    });
    S.stage.classList.toggle("qr-empty", !!S.ghost);
    measure();
    if (S.ghost) armTaper(S.flames.get("ghost"), false);
    else if (!S.pending.size) hideTaper();
    kick();
  }
  function renderList() {
    S.listEl.innerHTML = listHTML();
  }

  /* ---------- matjet ---------- */
  const relPos = (el) => { let x = 0, y = 0; while (el && el !== S.stage) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return { x, y }; };
  function measure() {
    if (!S) return;
    const W = S.stage.clientWidth, Hh = S.stage.clientHeight;
    if (!W || !Hh) return;
    const dpr = Math.min(window.devicePixelRatio || 1, isLite() ? 1.25 : 2);
    if (S.W !== W || S.Hh !== Hh || S.dpr !== dpr) {
      S.W = W; S.Hh = Hh; S.dpr = dpr;
      S.cv.width = Math.round(W * dpr); S.cv.height = Math.round(Hh * dpr);
    }
    S.flames.forEach((f) => {
      const p = relPos(f.body);
      f.cw = f.body.offsetWidth; f.x = p.x + f.cw / 2; f.y = p.y;
      f.wl = clamp(f.cw * 0.34, 4, 9);           // gjatësia e fitilit
      f.fh = clamp(f.cw * 1.95, 17, 44);          // lartësia e flakës
    });
    S.rest = { x: W - 30, y: Hh - 112 };
    if (S.taper && !S.taper.drag && !S.taper.tw) placeTaper(S.taper.home ? S.rest.x : S.taper.x, S.taper.home ? S.rest.y : S.taper.y);
    if (!S.running) drawStatic();
  }

  /* ---------- qiri-ndezësi ---------- */
  function placeTaper(x, y) {
    const T = S.taper; if (!T) return;
    T.vx = T.x == null ? 0 : (x - T.x); T.x = x; T.y = y;
    S.taperEl.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(-32deg)`;
  }
  function armTaper(target, auto) {
    if (!target) return;
    S.target = target;
    if (!S.taper) { S.taper = { x: null, y: null, vx: 0, lean: 0, home: true, k: 0 }; }
    S.taper.home = true;
    placeTaper(S.rest.x, S.rest.y);
    S.taperEl.classList.add("on");
    S.hint.textContent = "Afroje flakën te fitili";
    S.hint.classList.add("on");
    clearTimeout(S.autoT);
    if (auto) S.autoT = setTimeout(autoLight, 1500);
    kick();
  }
  function hideTaper() {
    clearTimeout(S.autoT);
    S.target = null;
    if (S.taperEl) S.taperEl.classList.remove("on");
    if (S.hint) S.hint.classList.remove("on");
    setTimeout(() => { if (S && !S.target) S.taper = null; }, 450);
  }
  function tweenTaper(to, ms) {
    const T = S.taper; if (!T) return Promise.resolve();
    const from = { x: T.x, y: T.y }, t0 = performance.now(), arc = Math.min(60, Math.hypot(to.x - from.x, to.y - from.y) * 0.25);
    return new Promise((res) => { T.tw = { from, to, t0, ms, arc, res }; kick(); });
  }
  // flaka e qiri-ndezësit takon fitilin?
  const flamePt = () => ({ x: S.taper.x + S.taper.lean * 6, y: S.taper.y - 9 });
  async function autoLight() {
    const f = S && S.target; if (!f || f.st !== "unlit" || !S.taper || S.taper.drag || S.taper.busy) return;
    if (reduced()) { ignite(f); return; }
    S.taper.busy = true; S.taper.home = false;
    S.hint.classList.remove("on");
    await tweenTaper({ x: f.x + 6, y: f.y - f.wl + 4 }, 950);
    if (!S || S.target !== f) return;
    S.taper.busy = false;   // kontakti e ndez vetë në kuadrin pasues
  }
  async function retreat() {
    if (!S || !S.taper) return;
    S.taper.busy = true; S.taper.home = true;
    await tweenTaper({ x: S.rest.x, y: S.rest.y }, 700);
    if (S && S.taper) S.taper.busy = false;
    if (S && !S.target) hideTaper();
  }

  /* ---------- ndezja dhe shuarja ---------- */
  function saveNew(names, kind) {
    const { H } = S, all = H.store.get("candles." + S.pid, []);
    const rec = { for: names, at: Date.now(), kind: KIND(kind) };
    all.unshift(rec);
    H.store.set("candles." + S.pid, all);
    H.store.set("candleDraft." + S.pid, "");
    if (S.draft) S.draft.value = "";
    H.sync();
    S.live = H.list().slice().sort((a, b) => a.at - b.at);
    return rec;
  }
  function ignite(f) {
    if (!f || (f.st !== "unlit")) return;
    if (f.key === "ghost") {   // qiriri i parë: ruhet në çastin e ndezjes, me emrat e shkruar
      const rec = saveNew(S.H.names(S.draft ? S.draft.value : "").join(", ").slice(0, 4000), S.H.kind());
      S.flames.delete("ghost"); f.key = String(rec.at); f.el.dataset.at = rec.at; S.flames.set(f.key, f);
      f.el.classList.remove("ghost"); S.ghost = false; S.stage.classList.remove("qr-empty");
      f.el.setAttribute("aria-label", label(rec));
    }
    S.pending.delete(+f.key);
    f.el.classList.remove("unlit", "new"); f.el.classList.add("lit");
    f.st = reduced() ? "lit" : "ign"; f.t0 = performance.now(); f.k = reduced() ? 1 : 0; f.catchK = 0;
    S.target = null;
    S.hint.classList.remove("on");
    if (!reduced()) {
      burst(f.x, f.y - f.wl, f.dead ? 9 : 15);
      S.flash = 1;
      try { S.H.sfx && S.H.sfx.crackle && S.H.sfx.crackle(3); } catch (e) { /* */ }
    }
    S.H.haptic([10, 40, 22]);
    S.H.toast("Qiriri u ndez");
    renderList();
    if (S.taper) setTimeout(retreat, reduced() ? 0 : 520);
    if (reduced()) { hideTaper(); drawStatic(); }
    kick();
  }
  function die(f) {
    if (!f || (f.st !== "lit" && f.st !== "ign")) return;
    f.st = "die"; f.t0 = performance.now();
    if (!wantRun()) doneDie(f);
    else setTimeout(() => { if (S && f.st === "die") doneDie(f); }, 2600);   // edhe kur shfletuesi ndal kuadrot
    kick();
  }
  // flaka u shua: fitili nxjerr një fije tymi që përdridhet, prushi i fitilit fiket ngadalë
  function doneDie(fl) {
    fl.st = "out"; fl.k = 0; fl.ember = reduced() ? 0 : 1;
    if (!reduced()) smoke(fl.x, fl.y - fl.wl, 2.6, 1);
    S.H.haptic(8);
    fl.el.classList.remove("lit"); fl.el.classList.add("spent");
    clearTimeout(S.rebuildT); S.rebuildT = setTimeout(() => { if (S) { buildStage(); renderList(); } }, reduced() ? 300 : 4200);
  }
  function burst(x, y, n) {
    if (isLite()) n = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = 40 + Math.random() * 110;
      S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 140, life: 0, max: 0.35 + Math.random() * 0.5, r: 0.8 + Math.random() * 1.1, hot: 1 });
    }
  }
  function smoke(x, y, dur, strength) {
    S.smokes.push({ x, y, until: performance.now() + dur * 1000, acc: 0, pts: [], ph: Math.random() * 9, a: strength || 1 });
  }

  /* ---------- cikli i animacionit ---------- */
  function wantRun() {
    if (!S || !S.visible || document.hidden || S.sheet) return false;   // nën fletën e emrave (me blur) flaka pushon
    if (reduced()) return false;
    // pa flakë, pa qiri-ndezës e pa tym nuk ka asgjë për të lëvizur
    for (const f of S.flames.values()) if (f.st === "lit" || f.st === "ign" || f.st === "die" || f.ember > 0 || f.catchK > 0) return true;
    return !!(S.target || (S.taper && S.taperEl.classList.contains("on")) || S.parts.length || S.smokes.length || S.flash);
  }
  function kick() {
    if (!S) return;
    if (wantRun()) { if (!S.running) { S.running = true; S.last = performance.now(); S.raf = requestAnimationFrame(frame); } }
    else { if (S.running) { S.running = false; cancelAnimationFrame(S.raf); S.raf = 0; } drawStatic(); }
  }
  function frame(ts) {
    S.raf = 0;
    if (!S || !S.running) return;
    const cap = isLite() ? 30 : 60, now = performance.now();
    if (now - S.last < 1000 / cap - 2) { S.raf = requestAnimationFrame(frame); return; }
    S.rawDt = Math.min(0.25, (now - S.last) / 1000);
    const dt = Math.min(0.05, S.rawDt); S.last = now;
    update(dt, now);
    if (!S) return;
    draw(now / 1000);
    if (!wantRun()) { S.running = false; return; }
    S.raf = requestAnimationFrame(frame);
  }

  function update(dt, now) {
    // anja e flakëve: pjerrësia e telefonit (nëse ka) me sustë, ose një lëkundje e lirë e ajrit
    const tgt = S.tilt == null ? 0 : clamp(-S.tilt / 50, -1, 1) * 0.32;
    S.leanV += (tgt - S.lean) * 26 * dt; S.leanV *= 1 - Math.min(1, 3.6 * dt); S.lean += S.leanV * dt;
    if (S.flash) S.flash = Math.max(0, S.flash - dt * 1.4);
    const T = S.taper;
    if (T && T.tw) {
      const w = T.tw, p = clamp((now - w.t0) / w.ms, 0, 1), e = easeIO(p);
      placeTaper(w.from.x + (w.to.x - w.from.x) * e, w.from.y + (w.to.y - w.from.y) * e - w.arc * Math.sin(Math.PI * p));
      if (p >= 1) { T.tw = null; w.res(); }
    }
    if (T) { T.lean += ((-clamp((T.vx || 0) / (dt * 900), -0.6, 0.6)) - T.lean) * Math.min(1, dt * 8); T.vx *= 0.6; }
    // kontakti: flaka e qiri-ndezësit mbi fitil → fitili kap zjarrin
    const f = S.target;
    if (T && f && f.st === "unlit") {
      const p = flamePt(), d = Math.hypot(p.x - f.x, p.y - (f.y - f.wl));
      if (d < 15) { f.catchK = Math.min(1, f.catchK + (S.rawDt || dt) / 0.45); if (f.catchK >= 1) ignite(f); }
      else f.catchK = Math.max(0, f.catchK - dt * 2);
    }
    S.flames.forEach((fl) => {
      if (fl.st === "ign") {
        const p = (now - fl.t0) / 1500;
        if (p >= 1) { fl.st = "lit"; fl.k = 1; fl.bloom = 1; }
        else {
          fl.k = p < 0.12 ? 0.2 * p / 0.12 : p < 0.42 ? 0.2 + 1.05 * easeOut((p - 0.12) / 0.3) : 1 + 0.25 * (1 - (p - 0.42) / 0.58) * Math.cos((p - 0.42) * 14);
          fl.bloom = 1 + 0.8 * Math.pow(1 - p, 2);
        }
      } else if (fl.st === "die") {
        const p = (now - fl.t0) / 1900;
        fl.k = Math.max(0, Math.pow(1 - p, 1.4));
        if (p >= 1) doneDie(fl);
      }
      if (fl.ember > 0) fl.ember = Math.max(0, fl.ember - dt / 4.5);
      // shkëndija dhe fije tymi të rralla nga flakët që digjen
      if (fl.st === "lit" && !isLite()) {
        if (Math.random() < dt * (fl.dead ? 0.06 : 0.14)) S.parts.push({ x: fl.x + (Math.random() - 0.5) * 3, y: fl.y - fl.wl - fl.fh * 0.9, vx: (Math.random() - 0.5) * 14, vy: -22 - Math.random() * 26, g: -4, life: 0, max: 1.4 + Math.random() * 1.4, r: 0.6 + Math.random() * 0.7, hot: 0 });
        if (Math.random() < dt * 0.025) smoke(fl.x, fl.y - fl.wl - fl.fh, 0.5, 0.35);
      }
    });
    for (let i = S.parts.length - 1; i >= 0; i--) {
      const p = S.parts[i]; p.life += dt;
      if (p.life >= p.max) { S.parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.vx += fbm(p.life * 2 + i) * 18 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    }
    S.smokes.forEach((s) => {
      if (now < s.until) { s.acc += dt; while (s.acc > 0.03) { s.acc -= 0.03; s.pts.push({ x: s.x, y: s.y, age: 0, ph: s.ph + s.pts.length * 0.07 }); } }
      s.pts.forEach((p) => {
        p.age += dt;
        p.y -= (16 + p.age * 9) * dt;
        p.x += (fbm(p.ph + p.age * 0.9) * 22 + Math.sin(p.age * 2.6 + s.ph) * 6 + S.lean * 30) * dt;
      });
      s.pts = s.pts.filter((p) => p.age < 3.4);
    });
    S.smokes = S.smokes.filter((s) => s.pts.length || now < s.until);
  }

  /* ---------- vizatimi ---------- */
  function flamePath(c, x, y, w, h, lean) {
    const tx = x + lean * h, ty = y - h, mx = x + lean * h * 0.38;
    c.beginPath();
    c.moveTo(x, y + w * 0.34);
    c.bezierCurveTo(x - w * 0.64, y + w * 0.3, mx - w * 0.6, y - h * 0.4, tx, ty);
    c.bezierCurveTo(mx + w * 0.6, y - h * 0.4, x + w * 0.64, y + w * 0.3, x, y + w * 0.34);
  }
  function drawFlame(c, x, y, h, w, lean, I, dead, bloom) {
    c.globalCompositeOperation = "lighter";
    // drita rreth flakës (e butë, e madhe) dhe drita mbi mjedis
    const gx = x + lean * h * 0.3, gy = y - h * 0.42;
    let r = h * (dead ? 2.3 : 3.1) * bloom;
    let g = c.createRadialGradient(gx, gy, 0, gx, gy, r);
    g.addColorStop(0, `rgba(255,${dead ? 160 : 180},${dead ? 92 : 96},${(dead ? 0.22 : 0.3) * I})`);
    g.addColorStop(0.42, `rgba(255,122,42,${(dead ? 0.07 : 0.1) * I})`);
    g.addColorStop(1, "rgba(255,100,30,0)");
    c.fillStyle = g; c.fillRect(gx - r, gy - r, r * 2, r * 2);
    // mbështjellja e flakës: blu në bazë, portokalli në skaje
    flamePath(c, x, y, w, h, lean);
    g = c.createLinearGradient(x, y + w * 0.34, x + lean * h, y - h);
    g.addColorStop(0, `rgba(60,90,255,${0.6 * I})`);
    g.addColorStop(0.13, `rgba(255,140,55,${0.7 * I})`);
    g.addColorStop(0.42, `rgba(255,${dead ? 176 : 192},${dead ? 84 : 92},${0.95 * I})`);
    g.addColorStop(0.82, `rgba(255,110,32,${0.55 * I})`);
    g.addColorStop(1, "rgba(255,80,20,0)");
    c.fillStyle = g; c.fill();
    // bërthama e bardhë-verdhë
    const cy = y - h * 0.3, cx = x + lean * h * 0.22;
    flamePath(c, x + lean * h * 0.05, y - h * 0.08, w * 0.56, h * 0.66, lean * 0.92);
    g = c.createRadialGradient(cx, cy, 0, cx, cy, h * 0.46);
    g.addColorStop(0, `rgba(255,255,242,${(dead ? 0.78 : 0.96) * I})`);
    g.addColorStop(0.6, `rgba(255,234,168,${0.66 * I})`);
    g.addColorStop(1, "rgba(255,200,110,0)");
    c.fillStyle = g; c.fill();
    c.globalCompositeOperation = "source-over";
    // zona e errët e avullit pranë fitilit
    c.fillStyle = `rgba(110,50,18,${0.22 * I})`;
    c.beginPath(); c.ellipse(x + lean * h * 0.05, y - h * 0.1, w * 0.14, h * 0.12, lean * 0.5, 0, 6.29); c.fill();
  }
  function drawWick(c, x, y, wl, lean, k, ember, spent) {
    const tx = x + lean * wl * 0.9 + (spent ? wl * 0.35 : wl * 0.12), ty = y - wl * (spent ? 0.8 : 1);
    c.globalCompositeOperation = "source-over";
    c.strokeStyle = spent ? "#120a06" : "#24140a"; c.lineCap = "round"; c.lineWidth = Math.max(1.1, wl * 0.24);
    c.beginPath(); c.moveTo(x, y + 1); c.quadraticCurveTo(x + lean * 2, y - wl * 0.6, tx, ty); c.stroke();
    if (ember > 0.01) {
      c.globalCompositeOperation = "lighter";
      const g = c.createRadialGradient(tx, ty, 0, tx, ty, wl * 0.9 + 2);
      g.addColorStop(0, `rgba(255,${120 + 80 * ember | 0},60,${0.95 * ember})`); g.addColorStop(1, "rgba(255,60,20,0)");
      c.fillStyle = g; c.beginPath(); c.arc(tx, ty, wl * 0.9 + 2, 0, 6.29); c.fill();
    }
    return { x: tx, y: ty };
  }
  function drawWax(c, f, I) {
    // dylli i tejdukshëm ndriçohet nga brenda pranë flakës, pellgu i shkrirë shkëlqen
    const { x, y, cw } = f;
    c.globalCompositeOperation = "lighter";
    c.save(); c.translate(x, y + cw * 0.9); c.scale(1, 2.8);
    let g = c.createRadialGradient(0, 0, 0, 0, 0, cw * 1.05);
    g.addColorStop(0, `rgba(255,186,92,${0.36 * I})`); g.addColorStop(1, "rgba(255,150,60,0)");
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, cw * 1.05, 0, 6.29); c.fill(); c.restore();
    g = c.createRadialGradient(x, y, 0, x, y + 1, cw * 0.52);
    g.addColorStop(0, `rgba(255,246,206,${0.9 * I})`); g.addColorStop(0.6, `rgba(255,198,92,${0.6 * I})`); g.addColorStop(1, `rgba(220,140,40,${0.18 * I})`);
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y + 1, cw * 0.47, Math.max(1.4, cw * 0.15), 0, 0, 6.29); c.fill();
    // drita që bie mbi rërë dhe mbi qirinjtë fqinjë
    const r = 120 + cw * 3;
    g = c.createRadialGradient(x, y + 40, 0, x, y + 40, r);
    g.addColorStop(0, `rgba(255,150,60,${0.07 * I})`); g.addColorStop(1, "rgba(255,120,40,0)");
    c.fillStyle = g; c.fillRect(x - r, y + 40 - r, r * 2, r * 2);
  }
  function drawSmoke(c) {
    c.globalCompositeOperation = "source-over"; c.lineCap = "round"; c.lineJoin = "round";
    S.smokes.forEach((s) => {
      const p = s.pts;
      for (let i = 1; i < p.length; i++) {
        const a = p[i], b = p[i - 1], life = 1 - a.age / 3.4;
        c.strokeStyle = `rgba(214,204,194,${(0.3 * life * life * s.a).toFixed(3)})`;
        c.lineWidth = 1 + a.age * 3.6;
        c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(a.x, a.y); c.stroke();
      }
    });
  }
  function drawParts(c) {
    c.globalCompositeOperation = "lighter";
    S.parts.forEach((p) => {
      const l = 1 - p.life / p.max;
      c.fillStyle = p.hot ? `rgba(255,${200 + 55 * l | 0},${120 + 100 * l | 0},${l})` : `rgba(255,${150 + 60 * l | 0},70,${0.85 * l})`;
      c.beginPath(); c.arc(p.x, p.y, p.r * (p.hot ? 1 : 0.6 + l * 0.6), 0, 6.29); c.fill();
    });
  }
  function draw(t) {
    const c = S.ctx; if (!c || !S.W) return;
    c.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    c.clearRect(0, 0, S.W, S.Hh);
    let sum = 0, n = 0;
    const still = !S.running;
    S.flames.forEach((f) => {
      if (f.x == null) return;
      const lit = f.st === "lit" || f.st === "ign" || f.st === "die";
      const n1 = still ? 0 : fbm(t * 1.25 + f.seed), n2 = still ? 0 : fbm(t * 7.3 + f.seed * 3.1);
      const gust = still ? 0 : clamp((vn(t * 0.23 + f.seed * 1.7) - 0.7) * 3.3, 0, 1);
      const amp = (f.dead ? 0.6 : 1) * (f.st === "die" ? 2.4 : 1);
      const drift = still ? 0 : fbm(t * 0.37 + f.seed * 5.3) * 0.1 + n2 * 0.035 * (1 + gust * 3) * amp;
      const lean = S.lean + drift;
      if (lit && f.k > 0.001) drawWax(c, f, Math.min(1, f.k) * (f.dead ? 0.7 : 1));
      const tip = drawWick(c, f.x, f.y, f.wl, lean * 0.6, f.k, f.st === "unlit" ? f.catchK : f.ember, f.st === "out");
      if (lit && f.k > 0.001) {
        const k = f.k, flick = 1 + (0.07 * n1 + 0.05 * n2 * (1 + gust * 2)) * amp;
        const h = f.fh * (f.dead ? 0.86 : 1) * k * flick, w = f.fh * 0.36 * (0.55 + 0.45 * Math.min(1, k)) * (1 + 0.04 * n1 - 0.03 * n2);
        const I = clamp(Math.min(1, k * 1.4), 0, 1) * (f.dead ? 0.74 : 1) * (1 + 0.06 * n2);
        drawFlame(c, tip.x, tip.y + f.wl * 0.55, h, w, lean, I, f.dead, f.bloom || 1);
        sum += I * (f.dead ? 0.6 : 1); n++;
      }
    });
    // qiri-ndezësi
    const T = S.taper;
    if (T && T.x != null && S.taperEl.classList.contains("on")) {
      const n2 = still ? 0 : fbm(t * 8.1 + 77), n1 = still ? 0 : fbm(t * 1.4 + 31);
      const lean = S.lean + T.lean + (still ? 0 : fbm(t * 0.5 + 9) * 0.08);
      drawWick(c, T.x, T.y, 5, lean, 1, 0, false);
      drawFlame(c, T.x + lean * 3, T.y - 1.5, 25 * (1 + 0.07 * n1 + 0.06 * n2), 9.5, lean, 0.95, false, 0.9);
      sum += 0.5; n++;
    }
    drawSmoke(c);
    drawParts(c);
    c.globalCompositeOperation = "source-over";
    // drita e përgjithshme e kandilarit merr frymë me flakët
    const amb = clamp((n ? 0.32 + 0.12 * Math.min(6, n) : 0.08) * (n ? sum / n : 1) + (S.flash || 0) * 0.5, 0, 1);
    if (Math.abs((S.ambV || 0) - amb) > 0.01) { S.ambV = amb; S.amb.style.opacity = amb.toFixed(3); }
  }
  function drawStatic() { if (S && S.ctx && S.W) draw(0); }

  /* ---------- koha: qiriri shkurtohet në kohë reale, shuhet pas 24 orësh ---------- */
  function tick() {
    if (!S) return;
    const now = Date.now();
    let moved = false;
    S.flames.forEach((f) => {
      if (f.st === "unlit" && f.key !== "ghost" || f.st === "lit" || f.st === "ign") {
        const c = S.live && S.live.find((x) => String(x.at) === f.key); if (!c) return;
        const b = burnOf(c);
        f.el.style.setProperty("--burn", b.toFixed(4)); moved = true;
        if (now - c.at >= MS && f.st !== "unlit") { spent([c], S.pid); die(f); }   // ruhet menjëherë për «Ndize përsëri»
      }
    });
    S.listEl.querySelectorAll("li[data-at]").forEach((li) => {
      const c = S.live && S.live.find((x) => String(x.at) === li.dataset.at); if (!c) return;
      const l = li.querySelector(".qr-li-left"), bar = li.querySelector(".qr-li-bar i");
      if (l) l.textContent = now - c.at >= MS ? "U shua" : leftText(c);
      if (bar) bar.style.transform = `scaleX(${(1 - burnOf(c)).toFixed(4)})`;
    });
    if (moved) measure();
  }

  /* ---------- emrat e një qiriri ---------- */
  function findRec(at) {
    const live = S.H.store.get("candles." + S.pid, []).find((x) => x && x.at === at);
    if (live) return { c: live, out: false };
    const o = outList(S.pid).find((x) => x.at === at);
    return o ? { c: o, out: true } : null;
  }
  function setNames(at, txt) {
    const names = S.H.names(txt).join(", ").slice(0, 4000);
    const all = S.H.store.get("candles." + S.pid, []), c = all.find((x) => x && x.at === at);
    if (c) { if (c.for === names) return false; c.for = names; S.H.store.set("candles." + S.pid, all); S.H.sync(); return true; }
    const out = outList(S.pid), o = out.find((x) => x.at === at);
    if (o) { if (o.for === names) return false; o.for = names; put("candlesOut." + S.pid, out); return true; }
    return false;
  }
  function openSheet(at, focusAdd) {
    closeSheet();
    const r = findRec(at); if (!r) return;
    const { c } = r, H = S.H, dead = c.kind === "fjetur";
    const el = document.createElement("div");
    el.className = "sheet qr-sheet" + (dead ? " dead" : "");
    el.innerHTML = `<div class="sheet-card qr-card" role="dialog" aria-modal="true" aria-label="${dead ? "Për të fjeturit" : "Për të gjallët"}">
      <div class="qr-sh-head">
        <span class="qr-mf${r.out ? " off" : ""}" aria-hidden="true"><i></i></span>
        <div class="qr-sh-t"><p class="qr-sh-kind">${dead ? "Për të fjeturit" : "Për të gjallët"}</p>
          <p class="qr-sh-left">${r.out ? "U shua" : leftText(c)}</p></div>
        <button type="button" class="icon-btn qr-x" aria-label="Mbyll">${H.icon("close")}</button>
      </div>
      ${r.out ? "" : `<span class="qr-li-bar big"><i style="transform:scaleX(${(1 - burnOf(c)).toFixed(4)})"></i></span>`}
      <label for="qrNames">Emrat</label>
      <textarea id="qrNames" rows="4" maxlength="4000" placeholder="${dead ? "Gjyshi Kristo\nNëna Maria…" : "Nëna ime\nGjergji…"}">${H.esc(namesOf(c).join("\n"))}</textarea>
      <div class="qr-sh-act">
        <a class="btn glass" href="${prayHref(c.kind)}">${H.icon("cross")}<span>${prayName(c.kind)}</span></a>
        ${r.out ? `<button type="button" class="btn primary" data-relight>${H.icon("candle")}<span>Ndize përsëri</span></button>`
          : `<button type="button" class="btn primary" data-save><span>Ruaj</span></button>`}
      </div></div>`;
    document.body.appendChild(el);
    S.sheet = el; kick();
    const ta = el.querySelector("textarea");
    if (focusAdd) { ta.value = ta.value ? ta.value.replace(/\s*$/, "\n") : ""; setTimeout(() => { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }, 260); }
    let saveT = 0;
    const commit = (quiet) => { clearTimeout(saveT); const ch = setNames(at, ta.value); if (ch && !quiet) H.toast("U ruajt"); if (ch) { renderList(); const f = S.flames.get(String(at)); if (f) { const rr = findRec(at); if (rr) f.el.setAttribute("aria-label", label(rr.c)); } } return ch; };
    ta.addEventListener("input", () => { clearTimeout(saveT); saveT = setTimeout(() => commit(true), 700); });
    el.addEventListener("click", (e) => {
      if (e.target === el || e.target.closest(".qr-x")) { commit(false); closeSheet(); return; }
      if (e.target.closest("[data-save]")) { if (!commit(false)) H.toast("U ruajt"); closeSheet(); return; }
      if (e.target.closest("[data-relight]")) { commit(true); closeSheet(); relight(at); return; }
      if (e.target.closest("a[href]")) { commit(true); closeSheet(); }
    });
    S.sheetCommit = () => commit(true);
  }
  function closeSheet() {
    if (!S || !S.sheet) return;
    try { S.sheetCommit && S.sheetCommit(); } catch (e) { /* */ }
    const el = S.sheet; S.sheet = null; S.sheetCommit = null;
    el.classList.add("closing");
    setTimeout(() => el.remove(), 200);
    kick();
  }
  function relight(at) {
    const r = findRec(at); if (!r) return;
    put("candlesOut." + S.pid, outList(S.pid).filter((x) => x.at !== at));
    const rec = saveNew(r.c.for || "", r.c.kind);
    startNew(rec);
  }
  function startNew(rec) {
    if (reduced()) { buildStage(); renderList(); S.H.toast("Qiriri u ndez"); S.H.haptic([10, 40, 22]); return; }
    S.pending.add(rec.at);
    buildStage(); renderList();
    const f = S.flames.get(String(rec.at));
    try { S.stage.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) { /* */ }
    setTimeout(() => { if (S && f && f.st === "unlit") { measure(); armTaper(f, true); } }, 380);
  }

  /* ---------- ndërveprimi ---------- */
  function on(t, ev, fn, o) { t.addEventListener(ev, fn, o); S.offs.push(() => t.removeEventListener(ev, fn, o)); }
  function wire() {
    const { H, box } = S;
    on(S.draft, "input", () => H.store.set("candleDraft." + S.pid, S.draft.value));
    box.querySelectorAll(".qr-kind [data-k]").forEach((b) => on(b, "click", () => {
      if (b.getAttribute("aria-checked") === "true") return;
      H.setKind(b.dataset.k);
      box.querySelectorAll(".qr-kind [data-k]").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
      const dead = b.dataset.k === "fjetur";
      box.querySelector('label[for="qrFor"]').textContent = dead ? "Për prehjen e kujt?" : "Për kë lutesh?";
      S.draft.placeholder = dead ? "Gjyshi Kristo\nNëna Maria…" : "Nëna ime\nGjergji…";
      if (S.ghost) buildStage();
    }));
    on(box.querySelector("#qrForm"), "submit", (e) => {
      e.preventDefault();
      S.draft.blur();
      const names = H.names(S.draft.value).join(", ").slice(0, 4000);
      if (S.ghost) {
        const f = S.flames.get("ghost");
        try { S.stage.scrollIntoView({ block: "center", behavior: reduced() ? "auto" : "smooth" }); } catch (err) { /* */ }
        if (reduced()) { ignite(f); return; }
        // ruhet menjëherë; qiri-ndezësi afrohet vetë
        const rec = saveNew(names, H.kind());
        S.flames.delete("ghost"); f.key = String(rec.at); f.el.dataset.at = rec.at; S.flames.set(f.key, f);
        f.el.classList.remove("ghost"); S.ghost = false; S.stage.classList.remove("qr-empty");
        S.live = H.list().slice().sort((a, b) => a.at - b.at);
        renderList();
        armTaper(f, false); setTimeout(autoLight, 450);
        return;
      }
      startNew(saveNew(names, H.kind()));
    });
    // prekja e një qiriri: i pandezur → ndizet; i ndezur → emrat; i shuar → ndize përsëri
    let lp = null;
    on(S.tiers, "pointerdown", (e) => {
      const el = e.target.closest(".qr-c"); if (!el) return;
      clearTimeout(lp); lp = setTimeout(() => { lp = null; const f = S.flames.get(el.dataset.at); if (f && f.st === "unlit") { S.target = f; if (!S.taper) armTaper(f, false); autoLight(); H.haptic(6); } }, 520);
    });
    const cancelLp = () => { clearTimeout(lp); lp = null; };
    on(S.tiers, "pointerup", cancelLp); on(S.tiers, "pointercancel", cancelLp); on(S.tiers, "pointerleave", cancelLp);
    on(S.tiers, "contextmenu", (e) => { if (e.target.closest(".qr-c")) e.preventDefault(); });
    on(S.tiers, "click", (e) => {
      const el = e.target.closest(".qr-c"); if (!el) return;
      const f = S.flames.get(el.dataset.at); if (!f) return;
      if (f.st === "unlit") { S.target = f; if (!S.taper) armTaper(f, false); autoLight(); return; }
      if (f.key !== "ghost") openSheet(+f.key, false);
    });
    on(S.listEl, "click", (e) => {
      const o = e.target.closest("[data-open]"), a = e.target.closest("[data-add]");
      if (o) openSheet(+o.dataset.open, false);
      else if (a) openSheet(+a.dataset.add, true);
    });
    // tërhiqe qiri-ndezësin me gisht te fitili
    const T = S.taperEl;
    let drag = null;
    on(T, "pointerdown", (e) => {
      if (!S.taper || S.taper.busy) return;
      e.preventDefault(); e.stopPropagation();
      clearTimeout(S.autoT);
      S.taper.tw = null; S.taper.home = false;
      const s = S.stage.getBoundingClientRect();
      drag = { id: e.pointerId, dx: S.taper.x - (e.clientX - s.left), dy: S.taper.y - (e.clientY - s.top), s };
      S.taper.drag = true;
      try { T.setPointerCapture(e.pointerId); } catch (err) { /* */ }
      T.classList.add("held"); S.hint.classList.remove("on");
      kick();
    });
    on(T, "pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      e.preventDefault();
      placeTaper(clamp(e.clientX - drag.s.left + drag.dx, 8, S.W - 8), clamp(e.clientY - drag.s.top + drag.dy, 30, S.Hh - 10));
    });
    const up = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null; if (S.taper) S.taper.drag = false; T.classList.remove("held");
      if (S.target && S.target.st === "unlit") { if (S.target.key !== "ghost") S.autoT = setTimeout(autoLight, 2400); else setTimeout(() => { if (S && S.target && S.target.st === "unlit" && S.taper && !S.taper.drag) { S.taper.home = true; tweenTaper(S.rest, 600); S.hint.classList.add("on"); } }, 1600); }
    };
    on(T, "pointerup", up); on(T, "pointercancel", up);
    // pjerrësia e telefonit
    on(window, "deviceorientation", (e) => { if (e.gamma != null) S.tilt = e.gamma; }, { passive: true });
    on(document, "visibilitychange", () => { if (!document.hidden) tick(); kick(); });
    on(document, "keydown", (e) => { if (e.key === "Escape" && S.sheet) closeSheet(); });
    on(window, "resize", measure, { passive: true });
    if ("IntersectionObserver" in window) {
      S.io = new IntersectionObserver((en) => { S.visible = en.some((x) => x.isIntersecting); kick(); });
      S.io.observe(S.stage);
    }
    if ("ResizeObserver" in window) { S.ro = new ResizeObserver(() => measure()); S.ro.observe(S.stage); }
    try { const mq = matchMedia("(prefers-reduced-motion: reduce)"); on(mq, "change", kick); } catch (e) { /* */ }
    S.timers.push(setInterval(tick, 15000));
    // fontet/imazhi mund ta lëvizin paksa kandilarin pas vizatimit të parë
    S.timers.push(setTimeout(measure, 400), setTimeout(measure, 1200));
  }

  function stop() {
    if (!S) return;
    const s = S;
    try { closeSheet(); } catch (e) { /* */ }
    s.running = false; cancelAnimationFrame(s.raf);
    clearTimeout(s.autoT); clearTimeout(s.rebuildT);
    s.timers.forEach((t) => { clearInterval(t); clearTimeout(t); });
    s.offs.forEach((f) => { try { f(); } catch (e) { /* */ } });
    if (s.io) s.io.disconnect(); if (s.ro) s.ro.disconnect();
    S = null;
  }

  window.Qiri = { render, stop, spent, _state: () => S };
})();
