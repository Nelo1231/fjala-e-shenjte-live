/* Fjala e Shenjtë · Fluid
   Ora e përbashkët, sustat, gjeometria organike (sytha, qafa të lëngshme, fole konkave, menisk nga buza),
   kompozimi adaptiv, mbrojtja e përmbajtjes dhe kalimet e përbashkëta.
   Punon vetëm kur <html class="fx">. Përmbajtja (tekstet, ikonat, fotot) nuk deformohet kurrë: lëviz vetëm
   shtresa dekorative (SVG me aria-hidden, pa prekje). Kur çelësi fs.fx.fluid është fikur, ky skedar nuk bën asgjë. */
(() => {
  "use strict";
  const R = document.documentElement;
  const FX = (window.FX = window.FX || {});
  const lsGet = (k, d) => { try { const v = localStorage.getItem("fs.fx." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem("fs.fx." + k, JSON.stringify(v)); } catch (e) { /* */ } };
  FX.get = lsGet; FX.set = lsSet;
  /* ---------- Telefonat e dobët: <html class="lite"> ----------
     Vendoset një herë në nisje: ≤4 bërthama ose ≤4 GB kujtesë, ose kuadro të ngadalta në sekondat e para
     (kjo e fundit ruhet te fs.fx.liteAuto për nisjet e tjera). Detyrimi: localStorage fs.fx.lite = 1 (gjithmonë) / 0 (kurrë).
     Në lite: pa morfim me clip-path, pa materiale që lëvizin, pa susta; hapjet/mbylljet ≤160 ms vetëm me transform. */
  (() => {
    let force = null;
    try { const v = localStorage.getItem("fs.fx.lite"); if (v === "1" || v === "true") force = true; else if (v === "0" || v === "false") force = false; } catch (e) { /* */ }
    const on = (v) => { R.classList.toggle("lite", !!v); FX.lite = !!v; };
    if (force != null) { on(force); return; }
    const nv = navigator, weak = (nv.hardwareConcurrency || 8) <= 4 || (nv.deviceMemory || 8) <= 4;
    let seen = false; try { seen = localStorage.getItem("fs.fx.liteAuto") === "1"; } catch (e) { /* */ }
    on(weak || seen);
    if (weak || seen) return;
    // 3 s kuadro pas ngarkimit: mediana > 24 ms ose më shumë se një e katërta e kuadrove > 50 ms → lite
    const start = () => setTimeout(() => {
      if (document.visibilityState !== "visible") return;
      const ds = []; let last = 0; const t0 = performance.now();
      const judge = () => {
        if (ds.length < 20) return;
        const q = ds.slice().sort((a, b) => a - b), med = q[q.length >> 1], long = ds.filter((d) => d > 50).length / ds.length;
        if (med > 24 || long > 0.25) { on(true); try { localStorage.setItem("fs.fx.liteAuto", "1"); } catch (e) { /* */ } }
      };
      const f = (t) => { if (last) ds.push(t - last); last = t; if (t - t0 < 3000) requestAnimationFrame(f); else judge(); };
      requestAnimationFrame(f);
    }, 1200);
    if (document.readyState === "complete") start(); else addEventListener("load", start, { once: true });
  })();
  const lite = () => R.classList.contains("lite");
  // telefonat (prekje) / një panel: kalimet e faqeve i bën js/layers.js; sipërfaqja SVG e kalimit këtu do të ishte animacion i dytë
  const coarseQ = matchMedia("(pointer: coarse)"), singleQ = matchMedia("(max-width: 639px)");
  const noXfer = () => coarseQ.matches || (singleQ.matches && !!window.AxLayers);
  if (!R.classList.contains("fx")) { FX.active = false; return; }
  FX.active = true;

  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const f1 = (n) => Math.round(n * 10) / 10;
  const SVGNS = "http://www.w3.org/2000/svg";
  const svgEl = (tag, attrs) => { const e = document.createElementNS(SVGNS, tag); if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const mqRM = matchMedia("(prefers-reduced-motion: reduce)");
  FX.reduced = () => mqRM.matches;   // animacionet fluide janë gjithmonë të ndezura (pa opsion në aplikacion)

  /* ---------- Cilësia grafike: gjithmonë e plotë ---------- */
  FX.q = 2; R.dataset.fxq = 2;

  /* ---------- Ora e përbashkët: një rAF i vetëm, ndalet kur gjithçka qetësohet ----------
     ?fxslow=6 (ose FX.clock.slow(6)) ngadalëson çdo lëvizje; FX.clock.pause()/step(ms) për të parë frame-t e ndërmjetme. */
  const Clock = (() => {
    const tasks = new Set();
    let raf = 0, last = 0, paused = false;
    let slow = +(new URLSearchParams(location.search).get("fxslow") || lsGet("slow", 1)) || 1;
    function frame(t) {
      raf = 0;
      const raw = last ? Math.min(64, t - last) : 16.7; last = t;
      const dt = raw / slow;
      for (const f of [...tasks]) { let keep = true; try { keep = f(dt) !== false; } catch (e) { keep = false; console.warn("[fx]", e); } if (!keep) tasks.delete(f); }
      if (tasks.size && !paused) raf = requestAnimationFrame(frame); else last = 0;
    }
    const kick = () => { if (!raf && !paused && tasks.size) raf = requestAnimationFrame(frame); };
    return {
      add(f) { tasks.add(f); kick(); return () => tasks.delete(f); },
      slow(n) { slow = Math.max(1, +n || 1); lsSet("slow", slow); return slow; },
      get factor() { return slow; },
      pause() { paused = true; if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; },
      resume() { paused = false; kick(); },
      step(ms = 16.7) { for (const f of [...tasks]) if (f(ms) === false) tasks.delete(f); },
      get busy() { return tasks.size; },
    };
  })();
  FX.clock = Clock;

  /* ---------- Susta afër amortizimit kritik (k 260 · c 31 · m 0.9): pa kërcim, me shpejtësi të ruajtur ---------- */
  class Spring {
    constructor(x, o = {}) { this.x = x; this.t = x; this.v = 0; this.k = o.k || 260; this.c = o.c || 31; this.m = o.m || 0.9; this.eps = o.eps || 0.002; }
    to(t) { this.t = t; return this; }
    set(x) { this.x = this.t = x; this.v = 0; return this; }
    step(dt) {
      if (FX.reduced()) { this.x = this.t; this.v = 0; return true; }
      let s = dt / 1000;
      while (s > 1e-6) { const h = Math.min(s, 1 / 240); const a = (-this.k * (this.x - this.t) - this.c * this.v) / this.m; this.v += a * h; this.x += this.v * h; s -= h; }
      if (Math.abs(this.x - this.t) < this.eps && Math.abs(this.v) < this.eps * 8) { this.x = this.t; this.v = 0; return true; }
      return false;
    }
  }
  FX.Spring = Spring;
  // grup sustash për një drejtkëndësh (pozicion, përmasa, rreze)
  const RECT = ["x", "y", "w", "h", "r"];
  const rectSprings = (r, o) => Object.fromEntries(RECT.map((k) => [k, new Spring(r[k] || 0, o)]));
  const rectOf = (S) => ({ x: S.x.x, y: S.y.x, w: S.w.x, h: S.h.x, r: S.r.x });

  /* ---------- Gjeometria organike ---------- */
  // drejtkëndësh me qoshe të vazhdueshme (squircle i përafërt)
  function rr(x, y, w, h, r) {
    w = Math.max(w, 0.2); h = Math.max(h, 0.2);
    const a = Math.min(Math.max(r, 0) * 1.2, w / 2, h / 2), k = a * 0.64, X = x + w, Y = y + h;
    return `M${f1(x + a)} ${f1(y)}H${f1(X - a)}C${f1(X - a + k)} ${f1(y)} ${f1(X)} ${f1(y + a - k)} ${f1(X)} ${f1(y + a)}V${f1(Y - a)}C${f1(X)} ${f1(Y - a + k)} ${f1(X - a + k)} ${f1(Y)} ${f1(X - a)} ${f1(Y)}H${f1(x + a)}C${f1(x + a - k)} ${f1(Y)} ${f1(x)} ${f1(Y - a + k)} ${f1(x)} ${f1(Y - a)}V${f1(y + a)}C${f1(x)} ${f1(y + a - k)} ${f1(x + a - k)} ${f1(y)} ${f1(x + a)} ${f1(y)}Z`;
  }
  FX.rr = rr;
  // Kornizat e drejtimit: u përgjatë buzës së prindit, v jashtë saj. Pasqyrimi kthen në koordinata ekrani.
  const MAPS = {
    down: (E) => (u, v) => [u, E + v], up: (E) => (u, v) => [u, E - v],
    right: (E) => (u, v) => [E + v, u], left: (E) => (u, v) => [E - v, u],
  };
  // rect ekrani → kornizë (për prindin dhe fëmijën)
  function toFrame(dir, P, C) {
    if (dir === "down") return { E: P.y + P.h, pu0: P.x, pu1: P.x + P.w, c: { u0: C.x, u1: C.x + C.w, v0: C.y - (P.y + P.h), v1: C.y + C.h - (P.y + P.h), r: C.r } };
    if (dir === "up") return { E: P.y, pu0: P.x, pu1: P.x + P.w, c: { u0: C.x, u1: C.x + C.w, v0: P.y - (C.y + C.h), v1: P.y - C.y, r: C.r } };
    if (dir === "right") return { E: P.x + P.w, pu0: P.y, pu1: P.y + P.h, c: { u0: C.y, u1: C.y + C.h, v0: C.x - (P.x + P.w), v1: C.x + C.w - (P.x + P.w), r: C.r } };
    return { E: P.x, pu0: P.y, pu1: P.y + P.h, c: { u0: C.y, u1: C.y + C.h, v0: P.x - (C.x + C.w), v1: P.x - C.x, r: C.r } };
  }
  /* Tensioni sipërfaqësor adaptiv: pragu i lidhjes varet nga përmasat, hapësira, shpejtësia dhe marrëdhënia.
     Histerezë: lidhet poshtë 0.78·pragut, këputet mbi pragun. Qafa hollohet gradualisht para këputjes. */
  const REL = { attached: 1.35, bridged: 1, detached: 0.72, nested: 1.2 };
  function waist(st, gap, size, speed, rel, room) {
    const thr = (0.3 * size + 7) * (REL[rel] || 1) * (1 + Math.min(0.6, speed / 1400)) * clamp(room / 60, 0.6, 1.2);
    const x = gap / thr;
    if (st.on && x > 1) st.on = false; else if (!st.on && x < 0.78) st.on = true;
    if (!st.on) return 0;
    const base = Math.min(size * 0.26, 16);
    return Math.max(0.35, base * Math.pow(1 - sm(0, 1, x), 1.25));
  }
  /* Syth me qafë: prindi në v<0 (buza te v=0), fëmija te [v0,v1]. Kthen d për mbushje dhe për konturin (i hapur). */
  function bud(dir, P, C, hw) {
    const F = toFrame(dir, P, C), m = MAPS[dir](F.E), c = F.c;
    const w = c.u1 - c.u0, h = c.v1 - c.v0, g = c.v0;
    if (hw <= 0 || g <= 0.5 || w < 1 || h < 1) { const d = rr(C.x, C.y, C.w, C.h, C.r); return { fill: d, stroke: d }; }
    const pa = Math.min(P.r * 1.2, (F.pu1 - F.pu0) / 2);
    const flatC = Math.max(0, w / 2 - 1.5);
    const a = Math.min(c.r * 1.2, flatC - Math.min(hw + 2, w * 0.3), h / 2), k = Math.max(a, 0) * 0.64;
    let uc = (c.u0 + c.u1) / 2;
    uc = clamp(uc, F.pu0 + pa + hw + 2, F.pu1 - pa - hw - 2);
    uc = clamp(uc, c.u0 + a + hw, c.u1 - a - hw);
    const fs = Math.min(g * 0.8 + 3, hw * 1.6 + 6, 22);
    const bw = Math.max(hw, Math.min(hw + fs, uc - (F.pu0 + pa), F.pu1 - pa - uc));
    const cw = Math.max(Math.min(hw, flatC), Math.min(hw + fs, uc - (c.u0 + a), c.u1 - a - uc));
    const vm = g / 2, e = 3;
    const p = (u, v) => { const q = m(u, v); return f1(q[0]) + " " + f1(q[1]); };
    const A = Math.max(a, 0);
    const neckDownL = `M${p(uc - bw, 0)}C${p(uc - bw + (bw - hw) * 0.6, 0)} ${p(uc - hw, vm - g * 0.25)} ${p(uc - hw, vm)}C${p(uc - hw, vm + g * 0.25)} ${p(uc - cw + (cw - hw) * 0.6, g)} ${p(uc - cw, g)}`;
    const loop = `L${p(c.u0 + A, g)}C${p(c.u0 + A - k, g)} ${p(c.u0, g + A - k)} ${p(c.u0, g + A)}L${p(c.u0, c.v1 - A)}C${p(c.u0, c.v1 - A + k)} ${p(c.u0 + A - k, c.v1)} ${p(c.u0 + A, c.v1)}L${p(c.u1 - A, c.v1)}C${p(c.u1 - A + k, c.v1)} ${p(c.u1, c.v1 - A + k)} ${p(c.u1, c.v1 - A)}L${p(c.u1, g + A)}C${p(c.u1, g + A - k)} ${p(c.u1 - A + k, g)} ${p(c.u1 - A, g)}L${p(uc + cw, g)}`;
    const neckUpR = `C${p(uc + cw - (cw - hw) * 0.6, g)} ${p(uc + hw, vm + g * 0.25)} ${p(uc + hw, vm)}C${p(uc + hw, vm - g * 0.25)} ${p(uc + bw - (bw - hw) * 0.6, 0)} ${p(uc + bw, 0)}`;
    const stroke = neckDownL + loop + neckUpR;
    return { fill: stroke + `L${p(uc + bw, -e)}L${p(uc - bw, -e)}Z`, stroke };
  }
  FX.bud = bud; FX.waist = waist; FX.sm = sm;
  /* Fole konkave: buza e sipërme e kartës përkulet rreth një kontrolli rrethor (qendra te buza).
     Mbushje me harqe të sakta: filet konveks → hark i foles → filet konveks. */
  function notched(x, y, w, h, r, uN, rn, fr) {
    const a = Math.min(r * 1.2, w / 2, h / 2), k = a * 0.64, X = x + w, Y = y + h;
    let top = `M${f1(x + a)} ${f1(y)}`;
    if (rn > 0.4) {
      const d = Math.sqrt(Math.max(0, (rn + fr) ** 2 - fr * fr));
      const xl = uN - d, xr = uN + d, s = rn / (rn + fr);
      const tl = [uN + (xl - uN) * s, y + fr * s], tr = [uN + (xr - uN) * s, y + fr * s];
      top += `H${f1(xl)}A${f1(fr)} ${f1(fr)} 0 0 1 ${f1(tl[0])} ${f1(tl[1])}A${f1(rn)} ${f1(rn)} 0 0 0 ${f1(tr[0])} ${f1(tr[1])}A${f1(fr)} ${f1(fr)} 0 0 1 ${f1(xr)} ${f1(y)}`;
    }
    return top + `H${f1(X - a)}C${f1(X - a + k)} ${f1(y)} ${f1(X)} ${f1(y + a - k)} ${f1(X)} ${f1(y + a)}V${f1(Y - a)}C${f1(X)} ${f1(Y - a + k)} ${f1(X - a + k)} ${f1(Y)} ${f1(X - a)} ${f1(Y)}H${f1(x + a)}C${f1(x + a - k)} ${f1(Y)} ${f1(x)} ${f1(Y - a + k)} ${f1(x)} ${f1(Y - a)}V${f1(y + a)}C${f1(x)} ${f1(y + a - k)} ${f1(x + a - k)} ${f1(y)} ${f1(x + a)} ${f1(y)}Z`;
  }
  FX.notched = notched;
  /* Menisku nga buza e poshtme: nis si deformim i padukshëm, rritet në kodër me shpatulla konkave, bëhet panel. */
  function meniscus(W, H, L, Rr, top, p, pw, ox, ow) {
    const full = Rr - L, mid = (L + Rr) / 2;
    // kur paneli hapet nga një kontroll, kodra lind poshtë tij dhe zhvendoset drejt qendrës ndërsa zgjerohet
    const cx = ox == null ? mid : lerp(clamp(ox, L + 40, Rr - 40), mid, sm(0, 1, pw));
    const hgt = Math.max(0, (H - top) * p);
    const w = lerp(ow ? clamp(ow, 40, full) : Math.min(140, full * 0.36), full, pw);
    const l = cx - w / 2, r = cx + w / 2, yT = H - hgt;
    const rad = Math.min(lerp(w / 2, 28, sm(0.15, 0.9, p)), hgt, w / 2);
    const sh = Math.min(hgt * 0.9, lerp(46, 12, sm(0.2, 1, p)));
    return `M${f1(l - sh)} ${f1(H + 2)}C${f1(l - sh * 0.25)} ${f1(H)} ${f1(l)} ${f1(H - sh * 0.25)} ${f1(l)} ${f1(H - sh)}V${f1(yT + rad)}C${f1(l)} ${f1(yT + rad * 0.36)} ${f1(l + rad * 0.36)} ${f1(yT)} ${f1(l + rad)} ${f1(yT)}H${f1(r - rad)}C${f1(r - rad * 0.36)} ${f1(yT)} ${f1(r)} ${f1(yT + rad * 0.36)} ${f1(r)} ${f1(yT + rad)}V${f1(H - sh)}C${f1(r)} ${f1(H - sh * 0.25)} ${f1(r + sh * 0.25)} ${f1(H)} ${f1(r + sh)} ${f1(H + 2)}Z`;
  }

  /* ---------- Materialet (lexohen nga tokenat CSS) ---------- */
  const tok = (n) => getComputedStyle(R).getPropertyValue(n).trim();
  let MAT = {};
  const readMat = () => { MAT = { solid: tok("--fx-solid") || "#fffdf8", glass: tok("--fx-glass") || "rgba(255,250,245,.7)", rim: tok("--fx-rim") || "rgba(255,255,255,.85)", line: tok("--fx-line") || "rgba(214,140,100,.45)", shadow: tok("--fx-shadow") || "rgba(80,30,10,.18)" }; };
  readMat();
  // gradienti i përbashkët i materialit (i njëjti si kartat origjinale: 162°, bordo → bordo i errët)
  (() => {
    const s = svgEl("svg", { width: "0", height: "0", "aria-hidden": "true", style: "position:absolute;width:0;height:0;overflow:hidden" });
    const g = svgEl("linearGradient", { id: "fxMatG", x1: "0", y1: "0", x2: ".42", y2: "1" });
    [["0", "--fx-m1"], [".58", "--fx-m2"], ["1", "--fx-m3"]].forEach(([o, v]) => { const st = svgEl("stop", { offset: o }); st.style.stopColor = `var(${v})`; g.append(st); });
    const d = svgEl("defs"); d.append(g); s.append(d);
    (document.body || R).prepend(s);
  })();
  new MutationObserver(() => requestAnimationFrame(readMat)).observe(R, { attributes: true, attributeFilter: ["data-theme", "data-palette", "class"] });
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => requestAnimationFrame(readMat));

  /* Shtresa e lëkurës: <svg> dekorativ, pa prekje, i fshehur nga lexuesit e ekranit. Mbushjet në një grup me
     opacitet të përbashkët (mbivendosjet nuk dyfishohen); konturet sipër; maskat japin rrjedhjen e materialit. */
  let uid = 0;
  function makeSkin(host, cls) {
    const s = svgEl("svg", { class: "fx-skin " + (cls || ""), "aria-hidden": "true", focusable: "false" });
    const defs = svgEl("defs"), gf = svgEl("g", { class: "fx-fills" }), gs = svgEl("g", { class: "fx-strokes" });
    s.append(defs, gf, gs);
    host.prepend(s);
    return { svg: s, defs, gf, gs, id: "fx" + ++uid };
  }

  /* ---------- Mbrojtja e përmbajtjes (Guard) ----------
     Rajonet e mbrojtura: imazhet, teksti, ikonat, kontrollet. Kontrollohet një herë para kompozimit dhe
     me matematikë të lehtë (drejtkëndësha të ruajtur) gjatë lëvizjes, jo me matje DOM në çdo frame. */
  const Guard = {
    log: [],
    note(kind, el, msg) { this.log.push({ at: Date.now(), kind, msg, el: el && (el.className || el.tagName) }); if (this.log.length > 60) this.log.shift(); },
    overflowX(el) { return el.scrollWidth > el.clientWidth + 1; },
    // fjalë që del jashtë kutisë (fjalë shqipe e gjatë që nuk ndahet): kërkon më shumë gjerësi
    wordFits(el) { if (!el) return true; return el.scrollWidth <= el.clientWidth + 1; },
    lines(el) { if (!el) return 0; const lh = parseFloat(getComputedStyle(el).lineHeight) || 18; return Math.round(el.getBoundingClientRect().height / lh); },
    hit(a, b, pad = 0) { return a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad; },
    page() {
      const pane = $(".pane-list"), w = innerWidth;
      if (document.documentElement.scrollWidth > w + 1) this.note("overflow", document.documentElement, "faqja më e gjerë se ekrani");
      return pane;
    },
  };
  FX.guard = Guard;

  /* ---------- Panelet e lëngshme nga buza (të gjitha .sheet ekzistuese) ----------
     Paneli lind si menisk nga buza e poshtme; dialogët në mes lindin nga kontrolli që i hapi.
     Mbyllja: një kopje pa prekje e përmbajtjes tkurret mbrapsht në buzë (morfogjeneza e kundërt). */
  let lastTap = null;
  document.addEventListener("pointerdown", (e) => { const t = e.target.closest && e.target.closest("button, a, [role=button]"); if (t) { const r = t.getBoundingClientRect(); lastTap = { x: r.left, y: r.top, w: r.width, h: r.height, r: Math.min(r.height / 2, 22), at: Date.now(), el: t }; } }, { capture: true, passive: true });
  const live = new Map();
  let VW = innerWidth, VH = innerHeight;
  addEventListener("resize", () => { VW = innerWidth; VH = innerHeight; }, { passive: true });
  function sheetOpen(sh) {
    const card = $(".sheet-card", sh);
    if (!card || live.has(sh)) return;
    const st = { sh, card, p: new Spring(0, { k: 400, c: 40 }), pw: new Spring(0, { k: 520, c: 45 }) };
    live.set(sh, st);
    card.classList.add("fx-liquid");
    const skin = makeSkin(sh, "fx-sheet-skin");
    st.skin = skin;
    st.path = svgEl("path", { class: "fx-mat fx-sheetmat" }); st.rim = svgEl("path", { class: "fx-rim", fill: "none" });
    skin.gf.append(st.path); skin.gs.append(st.rim);
    const measure = () => { const r = card.getBoundingClientRect(); st.R = { x: r.left, y: r.top, w: r.width, h: r.height, r: 26 }; st.edge = r.bottom >= innerHeight - 2; };
    st.ro = new ResizeObserver(() => { measure(); drawSheet(st); });
    st.ro.observe(card);
    measure();
    const src = lastTap && Date.now() - lastTap.at < 1500 && lastTap.el && !sh.contains(lastTap.el) ? lastTap : null;
    st.src = src;
    // disku i muzikës dhe kapsula e radios: unaza bëhet panel (ring → kartë)
    const ring = src && src.el.matches(".disc, .radio-pill, .icon-btn, .rail-btn");
    if (!st.edge || ring) {   // dialog në mes ose burim rrethor: lind nga kontrolli i prekur (ose nga qendra)
      const o = src ? { ...src, r: ring ? Math.min(src.w, src.h) / 2 : src.r } : { x: innerWidth / 2 - 20, y: innerHeight / 2 - 20, w: 40, h: 40, r: 20 };
      st.S = rectSprings(o, { k: 410, c: 39 });
      st.S.y.k = 490; st.S.h.k = 365;
      RECT.forEach((k) => st.S[k].to(st.R[k]));
    } else if (src) { st.ox = src.x + src.w / 2; st.ow = src.w; }
    st.p.to(1); st.pw.to(1);
    if (lite()) { st.p.set(1); st.pw.set(1); if (st.S) RECT.forEach((k) => st.S[k].set(st.R[k])); drawSheet(st); return; }   // pa susta: forma e plotë menjëherë
    card.style.setProperty("--fx-c", "0");
    Clock.add((dt) => {
      const a = st.p.step(dt), b = st.pw.step(dt);
      let c = true; if (st.S) { RECT.forEach((k) => { st.S[k].to(st.R[k]); c = st.S[k].step(dt) && c; }); }
      drawSheet(st);
      return !(a && b && c) && live.has(sh);
    });
  }
  function drawSheet(st) {
    const p = st.p.x, W = VW, H = VH;
    st.skin.svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    let d;
    if (st.edge && !st.S) d = meniscus(W, H, st.R.x, st.R.x + st.R.w, st.R.y, sm(0, 1, p), sm(0.05, 0.85, st.pw.x), st.ox, st.ow);
    else { const r = st.S ? rectOf(st.S) : st.R; d = rr(r.x, r.y, r.w, r.h, r.r); }
    st.path.setAttribute("d", d); st.rim.setAttribute("d", d);
    st.path.style.opacity = sm(0.05, 0.55, p).toFixed(3);
    st.rim.style.opacity = (sm(0, 0.2, p) * (1 - 0.6 * sm(0.7, 1, p))).toFixed(3);
    const c = sm(0.55, 0.96, p);
    st.card.style.setProperty("--fx-c", c.toFixed(3));
  }
  function sheetClose(sh, removedCard) {
    const st = live.get(sh); if (!st) return;
    live.delete(sh); st.ro.disconnect();
    if (lite()) return;
    // telefonat: mbyllje e shpejtë (160 ms, vetëm transform/opacity) — kopja me sustë dukej sikur karta ngec para se të zhduket
    if (matchMedia("(pointer: coarse)").matches) {
      const c = (removedCard || st.card).cloneNode(true);
      c.removeAttribute("id"); $$("[id]", c).forEach((x) => x.removeAttribute("id"));
      c.setAttribute("aria-hidden", "true"); c.inert = true;
      c.style.cssText = `position:fixed;left:${st.R.x}px;top:${st.R.y}px;width:${st.R.w}px;height:${st.R.h}px;margin:0;z-index:999;pointer-events:none;--fx-c:1;`;
      document.body.append(c);
      const an = c.animate ? c.animate([{ transform: "none", opacity: 1 }, { transform: "translate3d(0,14px,0) scale(.97)", opacity: 0 }], { duration: 130, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }) : null;
      const end = () => c.remove();
      if (an) an.finished.then(end, end); else end();
      setTimeout(end, 400);
      return;
    }
    // kopje pa prekje: përmbajtja shuhet, sipërfaqja tkurret mbrapsht në buzë
    const ghost = document.createElement("div");
    ghost.className = "fx-ghost"; ghost.setAttribute("aria-hidden", "true"); ghost.inert = true;
    const skin = makeSkin(ghost, "fx-sheet-skin");
    const path = svgEl("path", { class: "fx-mat fx-sheetmat" }); skin.gf.append(path);
    const clone = (removedCard || st.card).cloneNode(true);
    clone.removeAttribute("id"); $$("[id]", clone).forEach((x) => x.removeAttribute("id"));
    clone.classList.add("fx-liquid"); clone.style.cssText = `position:fixed;left:${st.R.x}px;top:${st.R.y}px;width:${st.R.w}px;height:${st.R.h}px;margin:0;--fx-c:1;`;
    ghost.append(clone); document.body.append(ghost);
    if (FX.reduced()) { ghost.remove(); return; }
    const p = new Spring(st.p.x, { k: 480, c: 44 }); p.to(0);
    const S = st.S;
    // mbyllja: kthehet te burimi nga lindi (nëse ekziston ende), përndryshe te prekja e fundit
    let back = null;
    if (S && st.src && st.src.el.isConnected) { const b = st.src.el.getBoundingClientRect(); if (b.width) back = { x: b.left, y: b.top, w: b.width, h: b.height, r: st.src.el.matches(".disc, .radio-pill, .icon-btn, .rail-btn") ? Math.min(b.width, b.height) / 2 : st.src.r }; }
    if (!back && lastTap && Date.now() - lastTap.at < 3000 && !st.edge) back = lastTap;
    if (S && back) RECT.forEach((k) => S[k].to(back[k]));
    Clock.add((dt) => {
      const done = p.step(dt);
      let sdone = true; if (S) RECT.forEach((k) => { sdone = S[k].step(dt) && sdone; });
      const W = VW, H = VH; skin.svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      let d;
      if (st.edge && !S) d = meniscus(W, H, st.R.x, st.R.x + st.R.w, st.R.y, sm(0, 1, p.x), sm(0.1, 0.9, p.x), st.ox, st.ow);
      else { const r = S ? rectOf(S) : st.R; d = rr(r.x, r.y, r.w, r.h, r.r); }
      path.setAttribute("d", d); path.style.opacity = sm(0.02, 0.5, p.x).toFixed(3);
      clone.style.setProperty("--fx-c", sm(0.6, 0.95, p.x).toFixed(3));
      if (done && sdone) { ghost.remove(); return false; }
      return true;
    });
  }
  const visibleSheet = (sh) => sh.classList && sh.classList.contains("sheet") && !sh.hidden && sh.isConnected && $(".sheet-card", sh);
  new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === "attributes") {
        const sh = m.target;
        if (!sh.classList || !sh.classList.contains("sheet")) continue;
        if (visibleSheet(sh)) sheetOpen(sh); else if (live.has(sh)) sheetClose(sh);
      } else {
        m.addedNodes.forEach((n) => { if (n.nodeType === 1 && n.classList.contains("sheet") && visibleSheet(n)) requestAnimationFrame(() => visibleSheet(n) && sheetOpen(n)); });
        m.removedNodes.forEach((n) => { if (n.nodeType === 1 && live.has(n)) sheetClose(n, $(".sheet-card", n)); });
      }
    }
  }).observe(document.body, { childList: true, attributes: true, attributeFilter: ["hidden", "class"], subtree: false });
  // fletët ekzistuese në HTML (muzika, vargu, ndaj, shënimi, profilet) ndryshojnë atributin «hidden»
  $$("body > .sheet").forEach((sh) => new MutationObserver(() => { if (visibleSheet(sh)) sheetOpen(sh); else if (live.has(sh)) sheetClose(sh); }).observe(sh, { attributes: true, attributeFilter: ["hidden"] }));

  /* ---------- Kalimi i përbashkët: dera/karta bëhet faqja (dhe kthehet në derë) ----------
     Sipërfaqja lind nga elementi i prekur dhe zgjerohet në panel; teksti dhe imazhet e reja nuk shkallëzohen. */

  const XFER_SEL = ".door, .qk, .kn-cta, .tile, .gzc, .hub-card, .set-link";
  const Xfer = { el: null, path: null, S: null, a: null, pending: null };
  // çdo lidhje brenda aplikacionit që ka sipërfaqe (kartë, rresht, buton me ikonë) bëhet burim i kalimit
  const NOX = ".nav, .feed, .back-btn, .seg, .sheet, [data-noxfer]";
  const hostOf = (a) => {
    // kartat me formë lindin vetë nga simboli: pa sipërfaqen drejtkëndore të kalimit (që sillte formën e vjetër)
    if (!a || a.closest(NOX) || a.closest("[data-fluid-preserve], [data-probe], .v8-budded, .fx-skin-bud") || a.querySelector(".v8-sym, [data-bud]")) return null;
    const h = a.matches(XFER_SEL) ? a : a.closest(XFER_SEL);
    if (h) return h;
    const r = a.getBoundingClientRect();
    return r.width >= 36 && r.height >= 28 ? a : null;
  };
  FX.hostOf = hostOf;
  const imgOf = (h) => { const i = h.querySelector("img, [data-ic], [style*='background-image']"); if (!i) return ""; if (i.tagName === "IMG") return i.currentSrc || i.src; return i.dataset.ic || ((/url\(["']?([^"')]+)/.exec(i.style.backgroundImage) || [])[1]) || ""; };
  function xferLayer() {
    if (Xfer.el) return;
    Xfer.el = svgEl("svg", { class: "fx-xfer", "aria-hidden": "true" });
    Xfer.path = svgEl("path", { class: "fx-mat" });
    Xfer.rim = svgEl("path", { class: "fx-rim", fill: "none" });
    Xfer.el.append(Xfer.path, Xfer.rim);
    document.body.append(Xfer.el);
  }
  const paneRect = () => {
    const wideNow = innerWidth >= 640 && $(".pane-main") && getComputedStyle($(".pane-main")).display !== "none" && $(".pane-main").getBoundingClientRect().width > 0;
    const p = $(".pane-list"); const r = (wideNow ? $(".pane-list") : p).getBoundingClientRect();
    return { x: r.left + 6, y: r.top + 6, w: r.width - 12, h: Math.min(r.height, innerHeight) - 12, r: 30 };
  };
  function xferRun() {
    if (Xfer.run) return;
    Xfer.run = true;
    Clock.add((dt) => {
      let done = true;
      RECT.forEach((k) => { done = Xfer.S[k].step(dt) && done; });
      done = Xfer.a.step(dt) && done;
      const r = rectOf(Xfer.S), W = innerWidth, H = innerHeight;
      Xfer.el.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const d = rr(r.x, r.y, r.w, r.h, r.r);
      Xfer.path.setAttribute("d", d); Xfer.rim.setAttribute("d", d);
      Xfer.path.style.opacity = Xfer.a.x.toFixed(3);
      Xfer.rim.style.opacity = (Math.min(1, Xfer.a.x * 1.6) * 0.8).toFixed(3);
      if (done) { Xfer.run = false; if (Xfer.a.x < 0.01) Xfer.el.style.display = "none"; return false; }
      return true;
    });
  }
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey) return;
    if (FX.reduced() || lite() || noXfer()) return;
    const a = e.target.closest && e.target.closest("a[href^='#/']");
    const host = hostOf(a);
    if (!host) return;
    // ngjyrat e kartës përhapen në atmosferë ndërsa ajo bëhet faqe
    try { const u = imgOf(host); if (u && FX.ambient && FX.ambient.focus) FX.ambient.focus(u, host.getBoundingClientRect()); } catch (er) { /* */ }
    const r = host.getBoundingClientRect();
    if (!r.width) return;
    xferLayer(); Xfer.el.style.display = "";
    const rad = parseFloat(getComputedStyle(host).borderTopLeftRadius) || 24;
    const o = { x: r.left, y: r.top, w: r.width, h: r.height, r: Math.min(rad, r.height / 2) };
    Xfer.S = rectSprings(o, { k: 250, c: 31 });
    Xfer.a = new Spring(0.0, { k: 320, c: 36 }); Xfer.a.to(1);
    const T = paneRect();
    // bordi kryesor lëviz pak më shpejt: shtrirje organike, jo zmadhim uniform
    Xfer.S.y.k = 300; Xfer.S.h.k = 210;
    RECT.forEach((k) => Xfer.S[k].to(T[k]));
    Xfer.pending = { at: Date.now(), from: location.hash, href: a.getAttribute("href"), origin: { x: r.left + r.width / 2, y: r.top + r.height / 2 } };
    xferRun();
    // nëse rruga nuk ndryshon (e njëjta faqe), sipërfaqja tretet vetë
    setTimeout(() => { if (Xfer.pending && Date.now() - Xfer.pending.at > 1400) { Xfer.a.to(0); xferRun(); Xfer.pending = null; } }, 1500);
  }, true);

  /* ---------- Shfaqja e faqes: përmbajtja shfaqet me drejtim nga origjina (pa shkallëzim) ---------- */
  const ScrollFlow = (() => {
    const SEL = ".door, .qk, .card, .news-card, .tile, .jr-card, .nt-b, .list-item, .today-card, .fast-card, .hub-card, .set-sec, .gzc, .site-link, .kn-cta";
    const NO = ".feed, .sheet, .seg, .kn-strip, .kn-hs, .nav";
    const last = new WeakMap(), sp = new Map();
    let list = [], listSc = null, listAt = 0, run = false;
    // pozicionet maten një herë (çdo 900 ms) dhe pastaj llogariten nga lëvizja: asnjë lexim i faqes brenda lëvizjes
    const collect = (sc, y) => {
      const now = performance.now();
      if (sc !== listSc || now - listAt > 900) { listSc = sc; listAt = now;
        list = $$(SEL, sc === document.scrollingElement ? document : sc).filter((el) => !el.closest(NO)).map((el) => { const r = el.getBoundingClientRect(); return { el, t: r.top + y, h: r.height }; }); }
      return list;
    };
    const tick = (dt) => {
      sp.forEach((s, el) => {
        const done = s.step(dt);
        if (s.x > 16) s.x = 16; else if (s.x < -16) s.x = -16;
        // shkruhet vetëm kur ndryshimi shihet (≥ ½ px): më pak rillogaritje stili në çdo kuadër
        const q = done || !el.isConnected ? 0 : Math.round(s.x * 2) / 2;
        if (q !== s.w) { s.w = q; el.style.translate = q ? `0 ${q}px` : ""; }
        if (done || !el.isConnected) sp.delete(el);
      });
      if (!sp.size) { run = false; return false; }
      return true;
    };
    // fikur (3.12.2026): kartat që mbeteshin pas dhe kërcenin me sustë gjatë scroll-it dukeshin si dridhje te «Lexo»;
    // lëvizja tani është e njëtrajtshme si në çdo faqe. Kodi mbetet: SCROLL_FLOW = true e rikthen.
    const SCROLL_FLOW = false;
    addEventListener("scroll", (e) => {
      if (!SCROLL_FLOW || !R.classList.contains("fx") || FX.reduced() || R.classList.contains("fx-calm")) return;
      const sc = e.target === document ? document.scrollingElement : e.target;
      if (!(sc instanceof Element) || sc.closest(NO)) return;
      const now = performance.now(), y = sc.scrollTop, pr = last.get(sc); last.set(sc, { y, t: now });
      if (!pr || now - pr.t > 100) return;
      const v = clamp((y - pr.y) / Math.max(6, now - pr.t), -4, 4);
      if (Math.abs(v) < 0.04) return;
      const H = innerHeight;
      let n = 0;
      collect(sc, y).forEach(({ el, t, h }) => {
        const top = t - y; if (!h || top + h < -60 || top > H + 60 || n >= 12) return; n++;
        const k = clamp((top + h / 2) / H, 0, 1), lag = v > 0 ? 0.25 + 0.75 * k : 1 - 0.75 * k;
        let s = sp.get(el); if (!s) sp.set(el, (s = new Spring(0, { k: 150, c: 17 })));
        s.v += v * lag * 22;   // kartat mbeten pak pas lëvizjes dhe bashkohen përsëri me elasticitet
      });
      if (!run && sp.size) { run = true; Clock.add(tick); }
    }, { passive: true, capture: true });
    return { get busy() { return sp.size; } };
  })();
  FX.scrollFlow = ScrollFlow;

  /* ---------- Kthimi: faqja tkurret mbrapsht në derën nga erdhi ---------- */
  function backXfer(fromHash) {
    if (!fromHash || FX.reduced() || lite() || noXfer()) return false;
    const want = fromHash.replace(/\/$/, "");
    const host = $$(`a[href="${CSS.escape(want)}"]`, $(".pane-list") || document).map(hostOf).find(Boolean);
    if (!host) return false;
    const r = host.getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.top > innerHeight) return false;
    xferLayer(); Xfer.el.style.display = "";
    const T = paneRect();
    Xfer.S = rectSprings(T, { k: 240, c: 31 });
    Xfer.a = new Spring(1, { k: 160, c: 25 });
    const rad = parseFloat(getComputedStyle(host).borderTopLeftRadius) || 24;
    const to = { x: r.left, y: r.top, w: r.width, h: r.height, r: Math.min(rad, r.height / 2) };
    RECT.forEach((k) => Xfer.S[k].to(to[k]));
    host.classList.add("fx-hold");
    setTimeout(() => { Xfer.a.to(0); xferRun(); host.classList.remove("fx-hold"); }, 300 * Clock.factor);
    xferRun();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  /* ---------- Hyrja në faqe (thirret nga route() te app.js) ---------- */
  let prevHash = location.hash || "#/", firstArrive = true;
  /* ikonat e shenjta nuk priten kurrë: çdo miniaturë ikone shfaqet e plotë (contain), hapësira mbushet me paletën e saj */
  const ICON_RX = /\/(ikonat_shqiptare|hyjlindesja|krishti|apostujt|ikonat|ikona)\//;
  function protectIcons(root) {
    if (!root) return;
    $$("[style*='background-image']", root).forEach((el) => {
      if (el.classList.contains("reel-bg") || el.dataset.fxp) return;
      const src = el.dataset.ic || el.style.backgroundImage;
      if (!el.closest("[data-artwork=sacred]") && !ICON_RX.test(src || "")) return;
      el.dataset.fxp = "1";
      el.style.backgroundSize = "contain"; el.style.backgroundRepeat = "no-repeat"; el.style.backgroundPosition = "center";
      const url = el.dataset.ic || (/url\(["']?([^"')]+)/.exec(el.style.backgroundImage) || [])[1];
      if (FX.palette && url) FX.palette(url).then((p) => { if (p) el.style.backgroundColor = p.k; });
    });
    $$("img", root).forEach((im) => {
      if (im.dataset.fxp || !im.closest("[data-artwork=sacred]") && !ICON_RX.test(im.getAttribute("src") || im.dataset.src || "")) return;
      if (getComputedStyle(im).objectFit === "cover") { im.dataset.fxp = "1"; im.style.objectFit = "contain"; }
    });
  }
  FX.protectIcons = protectIcons;
  // kartat me ikonë (Ikona e ditës, Sot në Kishë): Deep Glass me ngjyrat e ikonës së tyre
  function tintCards(root) {
    if (!root || !FX.palette || FX.get("colors", true) === false) return;
    $$(".icon-banner, .today-card", root).forEach((c) => {
      if (c.dataset.fxt) return;
      const src = (c.querySelector("[data-ic]") || {}).dataset?.ic || ((c.querySelector("img") || {}).currentSrc) || "";
      if (!src) return;
      c.dataset.fxt = "1";
      FX.palette(src).then((p) => { if (!p) return; c.style.setProperty("--cp1", p.d); c.style.setProperty("--cp2", p.s); c.style.setProperty("--cpd", p.k); c.classList.add("fx-tinted"); });
    });
  }
  // përmbajtja që vjen më vonë (ikona e ditës, lajmet, kartat e ngarkuara) kalon nga e njëjta mbrojtje dhe kompozim
  let mqT = 0;
  const panesMO = new MutationObserver(() => {
    if (mqT) return;
    mqT = requestAnimationFrame(() => {
      mqT = 0;
      [$(".pane-list"), $(".pane-main")].forEach((p) => { if (!p) return; try { const g = groupify(p); if (g) window.FluidHost.mount(g); if (!FX.learn?.privateRoute?.(location.hash)) { protectIcons(p); tintCards(p); idleFix(p); } } catch (e) { /* */ } });
    });
  });
  /* Vetëkorrigjimi i tekstit: asnjë fjali e prerë me «…» ose e fshehur. Teksti që nuk hyn në një rresht
     kalon natyrshëm në disa rreshta (sipërfaqja rritet sipas tij). Miniaturat dekorative përjashtohen. */
  // kontrolli i teksteve të prera mat çdo element: bëhet kur telefoni është i lirë, një herë për çdo valë ndryshimesh
  const idleFix = (p) => { if (p.__uq) return; p.__uq = 1; (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(() => { p.__uq = 0; try { unclip(p); } catch (e) { /* */ } }, { timeout: 1500 }); };
  const UNCLIP_SKIP = ".feed, .gzc-paper, .fx-skin, .seg, .nav, input, textarea, select, [aria-hidden='true']";
  function unclip(root) {
    // tekstet e gjata të leximit nuk kanë «…»; kontrolli bëhet vetëm në faqet me kartë (kosto e ulët)
    if (root.getElementsByTagName("*").length > 2500) return;
    const els = root.querySelectorAll("small, span, b, strong, em, p, h1, h2, h3, h4, a, label, i, div"), hit = [];
    for (const el of els) {
      if (el.dataset.fxu || !el.clientWidth || el.scrollWidth <= el.clientWidth + 1) continue;
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 2)) continue;
      if (el.closest(UNCLIP_SKIP)) continue;
      const cs = getComputedStyle(el);
      if (!(cs.textOverflow === "ellipsis" || ((cs.overflowX === "hidden" || cs.overflowX === "clip") && cs.whiteSpace.includes("nowrap")))) continue;
      hit.push(el);
    }
    for (const el of hit) {
      el.dataset.fxu = "1";
      el.style.whiteSpace = "normal"; el.style.textOverflow = "clip"; el.style.overflow = "visible"; el.style.webkitLineClamp = "unset";
      Guard.note("fix", el, "tekst i prerë → disa rreshta");
    }
  }
  FX.unclip = unclip;

  /* Grupet kudo: çdo seksion me titull (titull + dyer/lista) dhe çdo rubrikë e palosshme (details.ks-cat) bëhet një kartë
     grupi. Prekja e kartës shpalos nënfaqet poshtë saj (FluidHost); prekja e një nënfaqeje hap faqen. Origjinalet mbeten
     në vend, të fshehura, me lidhjet, kërkimin dhe veprimet e tyre (nënfaqja thërret elementin origjinal). */
  const G_ITEMS = ":scope > a, :scope > button";
  // ekranet me të dhëna personale nuk ndryshohen (si te FluidHost); Shpirti si faqe lejohet, pa u mësuar
  const G_PRIV = /^(rrefimi|shqyrtimi|shenime|diptiket|kungimi|kanuni|mjekesia|autori|au-|mbrojtesi|emri|sfida|lutja|kathizma)/;
  const gText = (el, sel) => { const n = el.querySelector(sel); return n ? n.textContent.trim().replace(/\s+/g, " ") : ""; };
  const gLabel = (d) => gText(d, "b") || gText(d, "span") || d.textContent.trim().replace(/\s+/g, " ");
  const gIcon = (d) => { const m = d.querySelector(".dm"); if (m) return m.innerHTML; const s = d.querySelector("svg"); return s ? s.outerHTML : ""; };
  const gRel = (d) => { const h = d.getAttribute("href"), real = d.matches("a[href]") && h && h !== "#";   // «#» = lidhje që hapet me JS: veprim, jo rrugë
    return { route: real ? h : "", label: gLabel(d), icon: gIcon(d), invoke: real ? null : () => d.click() }; };
  function gDoor(id, ic, title, sub, rel) {
    const a = document.createElement("a");
    a.className = "door fx-group"; a.href = location.hash || "#/"; a.dataset.noxfer = "";
    a.innerHTML = `<i class="dm"></i><b></b>${sub ? "<small></small>" : ""}`;
    a.firstChild.innerHTML = ic; a.querySelector("b").textContent = title; if (sub) a.querySelector("small").textContent = sub;
    window.FluidHost.register(a, { id, kind: "navigation", relationships: rel });
    return a;
  }
  function groupify(root) {
    if (!root || !window.FluidHost || G_PRIV.test((location.hash || "").replace(/^#\/?/, ""))) return null;
    const here = (location.hash || "#/").split("?")[0];
    let made = null;
    // A. seksionet: titull + kuti me dyer, të paktën dy seksione në faqe
    const secs = $$("h2.hub-h, h3.hub-h", root).filter((h) => {
      const box = h.nextElementSibling;
      return box && !h.classList.contains("fx-grouped") && box.matches(".doors, .nt-list, .jr-list") && !box.closest(".fx-groups, [data-fluid-preserve]") &&
        !box.querySelector(".v8-unit") && $$(G_ITEMS, box).filter((d) => !d.hidden).length >= 2;
    });
    if (secs.length >= 2) {
      const wrap = document.createElement("div"); wrap.className = "doors fx-groups"; wrap.setAttribute("data-fluid-group", "");
      secs.forEach((h) => {
        const box = h.nextElementSibling, items = $$(G_ITEMS, box).filter((d) => !d.hidden);
        const title = h.textContent.trim().replace(/\s+/g, " ");
        wrap.append(gDoor("grp:" + here + ":" + title, h.querySelector("svg") ? h.querySelector("svg").outerHTML : gIcon(items[0]), title,
          items.map(gLabel).filter(Boolean).join(" · "), items.map(gRel)));
        h.classList.add("fx-grouped"); box.classList.add("fx-grouped");
      });
      secs[0].before(wrap); made = wrap;
    }
    // C. kartat-thirrje (Kinemaja, Argëtohu dhe Mëso, Shërbesat live, Shkolla, Programi): e njëjta logjikë si dyert
    $$(".gzc-list, .kl-list, .nt-list", root).forEach((c) => { if (!c.hasAttribute("data-fluid-group") && !c.closest("[data-fluid-preserve]")) { c.setAttribute("data-fluid-group", ""); made = made || c; } });
    $$("a.kn-cta, a.game-cta, button.mtf-open", root).forEach((a) => { if (a.closest("[data-fluid-group], [data-fluid-preserve]")) return;
      const w = document.createElement("div"); w.className = "doors fx-solo"; w.setAttribute("data-fluid-group", ""); a.before(w); w.append(a); made = made || w; });
    $$(".ch-new", root).forEach((c) => { if (!c.hasAttribute("data-fluid-group")) { c.setAttribute("data-fluid-group", ""); made = made || c; } });
    // B. rubrikat e palosshme (Kisha, Biblioteka): përmbledhja bëhet kartë, lidhjet bëhen nënfaqe
    $$("details.ks-cat", root).forEach((d) => {
      if (d.dataset.grp || d.closest("[data-fluid-preserve]")) return;
      const host = d.parentElement, sum = d.querySelector("summary"); if (!host || !sum) return;
      const items = $$(".site-links > a, .site-links > button, .kl-list > a, .kl-list > button", d);
      if (!items.length) return;
      let wrap = host._fxg;
      if (!wrap || !wrap.isConnected) { wrap = document.createElement("div"); wrap.className = "doors fx-groups"; wrap.setAttribute("data-fluid-group", ""); host.before(wrap); host._fxg = wrap; host.classList.add("fx-grouped-host"); }
      const title = gText(sum, "b") || sum.textContent.trim();
      const ic = sum.querySelector("svg") ? sum.querySelector("svg").outerHTML : "", rel = items.map(gRel);
      const door = gDoor("grp:" + here + ":" + title, ic, title, gText(sum, "small"), rel);
      (wrap._g || (wrap._g = [])).push({ title, ic, rel, door });
      d.dataset.grp = "1"; d.classList.add("fx-grouped");
      // kërkimi (Biblioteka) hap ose fsheh rubrikat origjinale: karta ndjek gjendjen e tyre
      const mirror = () => { door.hidden = d.hidden || d.open; };
      new MutationObserver(mirror).observe(d, { attributes: true, attributeFilter: ["hidden", "open"] }); mirror();
      wrap.append(door); made = wrap;
    });
    // Kisha: «Të reja nga Kisha» dhe «Arkivi» bëhen nënkategori brenda «Kisha jonë» (shtresë mbi shtresë)
    $$(".doors.fx-groups", root).forEach((w) => {
      if (!w._g || w._nested) return;
      const by = (rx) => w._g.find((g) => rx.test(g.title)), main = by(/^Kisha jon/i);
      const kids = [by(/^Të reja nga Kisha/i), by(/^Arkivi/i)].filter(Boolean);
      if (!main || !kids.length) return;
      w._nested = true;
      kids.forEach((g) => { main.rel.push({ route: "", label: g.title, icon: g.ic, children: { title: g.title, sym: g.ic, items: g.rel } }); g.door.classList.add("fx-nested"); });
    });
    return made;
  }
  FX.groupify = groupify;
  [$(".pane-list"), $(".pane-main")].forEach((p) => p && panesMO.observe(p, { childList: true, subtree: true }));
  // lutja, numëruesit, frymëmarrja dhe leximi i shenjtë: sipërfaqe të qeta, pa lëvizje dekorative
  const CALM_RX = /^#\/(komboskini|frymemarrja|lutja|kandili|kendi-lutjes|rrefimi|shqyrtimi|kungimi|kisha-lutjet|read|psaltiri\/|bibla\/|libri\/|lexime\/|sherbesat\/|kathizma|akathist|kanonet\/)/;
  FX.arrive = (hash, view) => {
    try { window.AxLayers?.arrive(); } catch (e) { /* */ }
    const pane = $(".pane-list"), main = $(".pane-main");
    R.classList.toggle("fx-calm", CALM_RX.test(hash || ""));
    [pane, main].forEach((p) => { try { groupify(p); } catch (e) { /* */ } });
    window.FluidHost?.arrive();
    if (!FX.learn?.privateRoute?.(hash)) [pane, main].forEach((p) => { if (p) { try { protectIcons(p); tintCards(p); idleFix(p); } catch (e) { /* */ } } });
    let origin = null;
    if (Xfer.pending) {   // dera u bë faqe: sipërfaqja tretet ndërsa përmbajtja shfaqet nga origjina
      origin = Xfer.pending.origin; Xfer.pending = null;
      setTimeout(() => { Xfer.a.to(0); xferRun(); }, 60);
    } else if (view !== "feed" && !noXfer() && !lite()) {
      // kthimi: pritet rikthimi i pozicionit të leximit, pastaj faqja tkurret në derën nga erdhi
      const ph = prevHash;
      requestAnimationFrame(() => requestAnimationFrame(() => backXfer(ph)));
    }

    if (FX.ambient) FX.ambient.arrive(view);
    if (FX.learn) FX.learn.visit(hash || "#/", view);
    if (firstArrive) { firstArrive = false; Cover.ready(); }
    Guard.page();
    prevHash = hash || "#/";
  };

  /* ---------- Shiriti i navigimit: kapsula që zgjatet drejt skedës së re dhe tkurret mbi të ---------- */
  const Nav = (() => {
    const nav = $(".nav"); if (!nav) return null;
    const cap = document.createElement("span");
    cap.className = "fx-navcap"; cap.setAttribute("aria-hidden", "true");
    nav.append(cap);
    const L = new Spring(0, { k: 420, c: 40 }), Rr = new Spring(0, { k: 420, c: 40 }), T = new Spring(0), B = new Spring(0);
    let ready = false, lastX = 0;
    const target = () => {
      const b = $('.nav-btn[aria-current="page"]', nav); if (!b) return null;
      const ic = $("svg", b) || b, r = ic.getBoundingClientRect(), n = nav.getBoundingClientRect(), br = b.getBoundingClientRect();
      if (!r.width) return null;
      // kapsula rreth ikonës, gjithmonë brenda butonit (kurrë jashtë ekranit)
      const w = Math.min(r.width + 22, br.width - 10), cx = r.left + r.width / 2;
      const l = clamp(cx - w / 2, br.left + 4, br.right - 4 - w);
      return { l: l - n.left, r: l + w - n.left, t: r.top - n.top - 3, b: r.bottom - n.top + 3, cx };
    };
    const draw = () => { cap.style.transform = `translate3d(${L.x.toFixed(2)}px,${T.x.toFixed(2)}px,0)`; cap.style.width = Math.max(8, Rr.x - L.x).toFixed(2) + "px"; cap.style.height = Math.max(8, B.x - T.x).toFixed(2) + "px"; };
    const go = (instant) => {
      const t = target(); if (!t) { cap.style.opacity = "0"; return; }
      cap.style.opacity = "1";
      if (!ready || instant) { L.set(t.l); Rr.set(t.r); T.set(t.t); B.set(t.b); ready = true; draw(); lastX = t.cx; return; }
      // buza që prin lëviz shpejt, ajo pas vjen me vonesë: shtrirje e lëngshme pa hapa të dukshëm
      const right = t.cx > lastX; lastX = t.cx;
      (right ? Rr : L).k = 520; (right ? Rr : L).c = 44; (right ? L : Rr).k = 170; (right ? L : Rr).c = 27;
      L.to(t.l); Rr.to(t.r); T.to(t.t); B.to(t.b);
      Clock.add((dt) => { const a = L.step(dt), b = Rr.step(dt), c = T.step(dt), d = B.step(dt); draw(); return !(a && b && c && d); });
    };
    // kapsula matet në kuadrin pasues (pas faqes së re), jo menjëherë mbi faqen e vjetër: një faqosje e vetme
    let goT = 0;
    new MutationObserver(() => { if (!goT) goT = requestAnimationFrame(() => { goT = 0; go(false); }); }).observe(nav, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
    new ResizeObserver(() => go(true)).observe(nav);
    addEventListener("resize", () => go(true));
    requestAnimationFrame(() => go(true));
    return { go, target, nav, cap };
  })();
  FX.nav = Nav;

  /* ---------- Kopertina origjinale (kryqi, titulli, autori) → aplikacioni ----------
     Kopertina mbetet e njëjta. Kur hyrja e saj mbaron dhe aplikacioni është gati, sfondi i saj bëhet material
     i lëngshëm që tkurret (kartë → kapsulë) në kapsulën e navigimit; kryqi udhëton i paprekur (vetëm shkallëzim
     uniform) drejt vendit të tij; titulli dhe autori shuhen pa u deformuar. Pa blic të bardhë, pa pritje të shtuar. */
  const Cover = (() => {
    // 7.12.2026: kopertina rri sa të hyjë kryqi (1.1 s) e pak më shumë, jo 2.3 s: Kreu del më shpejt
    const t0 = performance.now(), MIN = 1400;
    let sp = null, ready = false, owned = false, gone = false;
    const later = () => { if (!owned || gone || !ready) return; gone = true; setTimeout(exit, Math.max(0, MIN * Clock.factor - (performance.now() - t0))); };
    function exit() {
      if (!sp || !sp.isConnected) return;
      sp.style.pointerEvents = "none";
      // siguria: edhe kur telefoni i ngadalëson kuadrot, kopertina nuk mbetet kurrë mbi Kreun
      setTimeout(() => { if (sp.isConnected) { sp.style.transition = "opacity .3s"; sp.style.opacity = "0"; setTimeout(() => sp.remove(), 340); } }, 2200);
      if (FX.reduced()) { sp.style.transition = "opacity .35s"; sp.style.opacity = "0"; setTimeout(() => sp.remove(), 420); return; }
      const W = innerWidth, H = innerHeight;
      // gjithmonë te Kreu: materiali tkurret në kapsulën e Kreut dhe kryqi zbret drejt e poshtë mbi të
      const kb = $('.nav-btn[data-go="kreu"]'), ki = kb && ($("svg", kb) || kb), kr = ki && ki.getBoundingClientRect(), kbr = kb && kb.getBoundingClientRect();
      let to;
      if (kr && kr.width) { const w = Math.min(kr.width + 22, kbr.width - 10); to = { x: kr.left + kr.width / 2 - w / 2, y: kr.top - 3, w, h: kr.height + 6, r: (kr.height + 6) / 2 }; }
      else { const t = Nav && Nav.target(), nr = Nav && Nav.nav.getBoundingClientRect(); to = t && nr && nr.width ? { x: nr.left + t.l, y: nr.top + t.t, w: t.r - t.l, h: t.b - t.t, r: (t.b - t.t) / 2 } : { x: W / 2 - 30, y: H - 60, w: 60, h: 34, r: 17 }; }
      // materiali: i njëjti gradient i kopertinës, tani si sipërfaqe e lëngshme
      const svg = svgEl("svg", { class: "fx-cover", "aria-hidden": "true", viewBox: `0 0 ${W} ${H}` });
      const defs = svgEl("defs"), g = svgEl("radialGradient", { id: "fxCoverG", cx: ".5", cy: ".42", r: ".78" });
      [["0", "#5a1414"], [".55", "#2a0909"], ["1", "#120404"]].forEach(([o, c]) => g.append(svgEl("stop", { offset: o, "stop-color": c })));
      defs.append(g);
      const path = svgEl("path", { fill: "url(#fxCoverG)" }), rim = svgEl("path", { fill: "none", stroke: "rgba(241,204,114,.55)", "stroke-width": "1.2" });
      svg.append(defs, path, rim);
      sp.prepend(svg);
      sp.classList.add("fx-out");
      sp.style.setProperty("background", "transparent", "important");
      // kryqi: nga mesi i kopertinës te kryqi i shiritit (ekranet e gjera) ose te kapsula aktive
      const cr = $(".splash-cross", sp);
      let C = null;
      if (cr) {
        const c0 = cr.getBoundingClientRect();
        cr.getAnimations().forEach((an) => { try { an.finish(); } catch (e) { /* */ } });
        cr.style.setProperty("animation", "none", "important");
        // shiriti poshtë (telefoni): kryqi nuk lëviz as majtas as djathtas, vetëm zbret te Kreu
        const down = to.y > H * 0.55, ox = c0.left + c0.width / 2, br = null;
        const dst = { x: down ? ox : to.x + to.w / 2, y: to.y + to.h / 2, s: (to.h * 0.9) / c0.height };
        C = { el: cr, ox: c0.left + c0.width / 2, oy: c0.top + c0.height / 2, x: new Spring(0, { k: 150, c: 24 }), y: new Spring(0, { k: 170, c: 26 }), s: new Spring(1, { k: 170, c: 26 }), o: new Spring(1, { k: 120, c: 22 }), dst, brand: !!(br && br.width) };
        C.x.to(dst.x - C.ox); C.y.to(dst.y - C.oy); C.s.to(dst.s);
      }
      const S = rectSprings({ x: 0, y: 0, w: W, h: H, r: 0 }, { k: 190, c: 27 });
      S.y.k = 260; S.h.k = 175; S.r.k = 150;
      const a = new Spring(1, { k: 120, c: 22 });
      let tt = 0, phase = 0;
      Clock.add((dt) => {
        tt += dt;
        if (phase === 0 && tt > 90 * Clock.factor) { phase = 1; RECT.forEach((k) => S[k].to(to[k])); }
        let done = true; RECT.forEach((k) => { done = S[k].step(dt) && done; });
        const r = rectOf(S);
        // kartë → kapsulë: qoshet rriten bashkë me tkurrjen (asnjë drejtkëndësh i ngurtë), në fund bëhen kapsula
        r.r = Math.min(r.w, r.h) / 2 * lerp(0.04, 1, sm(0, 1, 1 - (r.h - to.h) / Math.max(1, H - to.h)) ** 0.6);
        // afër kapsulës materiali shkrihet në të (shuarje e butë, pa kufi të fortë)
        const near = 1 - sm(0, 1, (r.h - to.h) / Math.max(1, H * 0.25));
        if (phase === 1 && near > 0.55) a.to(0);
        done = a.step(dt) && done;
        const d = rr(r.x, r.y, r.w, r.h, r.r);
        path.setAttribute("d", d); rim.setAttribute("d", d);
        path.style.opacity = a.x.toFixed(3); rim.style.opacity = (sm(0.05, 0.5, 1 - Math.abs(near - 0.5) * 2) * a.x).toFixed(3);
        if (C) {
          let cd = C.x.step(dt) && C.y.step(dt); cd = C.s.step(dt) && cd;
          if (!C.brand && Math.abs(C.y.x - (C.dst.y - C.oy)) < 18) C.o.to(0);   // shuhet vetëm kur ka zbritur mbi Kreun
          cd = C.o.step(dt) && cd;
          C.el.style.transform = `translate3d(${C.x.x.toFixed(2)}px,${C.y.x.toFixed(2)}px,0) scale(${Math.max(0.01, C.s.x).toFixed(4)})`;
          C.el.style.opacity = (C.brand ? a.x : C.o.x).toFixed(3);
          done = done && cd;
        }
        if (done || (a.x < 0.01 && tt > 400)) { sp.remove(); return false; }
        return true;
      });
    }
    return {
      own(el) {
        sp = el; owned = true;
        // prekja e kopertinës e kalon menjëherë; siguria: nuk mbetet kurrë mbi aplikacion
        el.addEventListener("pointerdown", () => { if (!gone) { gone = true; exit(); } }, { once: true });
        setTimeout(() => { if (!gone) { gone = true; exit(); } }, 3600 * Clock.factor);
        later();
      },
      ready() { ready = true; later(); },
    };
  })();
  FX.cover = Cover;

  /* ---------- Kreu: veprimet e reel-it si flluska që lindin lart nga buza e poshtme ---------- */
  // (vizatohen me CSS; ngjyra e tyre vjen nga ambient.js përmes --fx-k1/--fx-k2)

  /* ---------- Mjet zhvillimi: mënyra e ngadaltë dhe hapat ---------- */
  FX.dev = {
    slow: (n) => Clock.slow(n), pause: () => Clock.pause(), resume: () => Clock.resume(), step: (ms) => Clock.step(ms),
    guard: () => Guard.log.slice(-20),
  };
})();
