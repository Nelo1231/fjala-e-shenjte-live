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
  FX.reduced = () => mqRM.matches || !!lsGet("reduce", false);

  /* ---------- Cilësia grafike: 2 e plotë · 1 e thjeshtë (pa qafa) · 0 minimale ---------- */
  const QPREF = lsGet("quality", "auto");
  FX.q = QPREF === "high" ? 2 : QPREF === "simple" ? 1 : QPREF === "min" ? 0 : R.classList.contains("eco") ? 1 : 2;
  const setQ = (q) => { FX.q = q; R.dataset.fxq = q; };
  setQ(FX.q);

  /* ---------- Ora e përbashkët: një rAF i vetëm, ndalet kur gjithçka qetësohet ----------
     ?fxslow=6 (ose FX.clock.slow(6)) ngadalëson çdo lëvizje; FX.clock.pause()/step(ms) për të parë frame-t e ndërmjetme. */
  const Clock = (() => {
    const tasks = new Set();
    let raf = 0, last = 0, paused = false;
    let slow = +(new URLSearchParams(location.search).get("fxslow") || lsGet("slow", 1)) || 1;
    // matja e qëndrueshme: vetëm gjatë lëvizjeve, jo në 2.5 sekondat e para; 3 dritare radhazi të rënda → ul cilësinë
    const t0 = performance.now(); let win = [], heavy = 0, lastDrop = 0;
    function perf(dt) {
      if (QPREF !== "auto" || performance.now() - t0 < 2500 || document.hidden) return;
      win.push(dt);
      if (win.length < 90) return;
      const avg = win.reduce((a, b) => a + b, 0) / win.length; win = [];
      heavy = avg > 24 ? heavy + 1 : 0;
      if (heavy >= 3 && FX.q > 0 && performance.now() - lastDrop > 10000) { heavy = 0; lastDrop = performance.now(); setQ(FX.q - 1); }
    }
    function frame(t) {
      raf = 0;
      const raw = last ? Math.min(64, t - last) : 16.7; last = t;
      perf(raw);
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
    if (!st.on || FX.q < 2) return 0;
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
  // maskë gradienti me drejtim: materiali rrjedh nga origjina (anchor) drejt anës së largët
  function flowMask(skin, key, dir) {
    const id = `${skin.id}-${key}`;
    let m = skin.defs.querySelector("#" + id + "m");
    if (m) return { m, g: skin.defs.querySelector("#" + id + "g"), id };
    const vec = { down: [0, 0, 0, 1], up: [0, 1, 0, 0], right: [0, 0, 1, 0], left: [1, 0, 0, 0] }[dir] || [0, 0, 0, 1];
    const g = svgEl("linearGradient", { id: id + "g", x1: vec[0], y1: vec[1], x2: vec[2], y2: vec[3] });
    g.append(svgEl("stop", { offset: "0", "stop-color": "#fff" }), svgEl("stop", { offset: "0", "stop-color": "#fff" }), svgEl("stop", { offset: "0", "stop-color": "#000" }));
    m = svgEl("mask", { id: id + "m", maskContentUnits: "objectBoundingBox" });
    const r = svgEl("rect", { x: "0", y: "0", width: "1", height: "1", fill: `url(#${id}g)` });
    m.append(r); skin.defs.append(g, m);
    return { m, g, id };
  }
  function setFlow(fm, t) {   // t 0..1: përparimi i materialit me buzë të zbutur
    const st = fm.g.children, edge = 0.28;
    st[1].setAttribute("offset", clamp(t * (1 + edge) - edge, 0, 1));
    st[2].setAttribute("offset", clamp(t * (1 + edge), 0, 1));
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

  /* ---------- Kompozimi adaptiv i dyerve (.doors) ----------
     A. përmbajtja (gjatësia e titullit, rreshtat, gjerësia) · B. konteksti (ora, ekrani) · C. përdorimi (learn.js).
     Rendi i HTML-së nuk ndryshon kurrë; ndryshojnë gjendja (kompakt · i gjerë · i zgjeruar) dhe gjeometria. */
  const GROUPS = () => (window.FSX && window.FSX.groups) || {};
  const doorKey = (a) => { const h = (a.getAttribute("href") || "").replace(/^#\//, ""); return h.split("/")[0]; };
  function composeDoors(box) {
    if (box.dataset.fxc) return;
    box.dataset.fxc = "1";
    const doors = [...box.children].filter((d) => d.classList.contains("door") && !d.hidden);
    if (!doors.length) return;
    const cols = getComputedStyle(box).gridTemplateColumns.split(" ").filter(Boolean).length || 2;
    const mod = FX.learn ? FX.learn.module() : "lexo";
    const sc = doors.map((d) => (FX.learn ? FX.learn.score(mod, doorKey(d)) : 0));
    // zgjedhja e sipërfaqes së zgjeruar: vetëm dyert që kanë nën-përmbajtje reale (grupet e Lexos)
    const G = GROUPS();
    const cand = doors.map((d, i) => [i, G[doorKey(d)] ? sc[i] + (i === 0 ? 4 : 0) : -1]).filter((x) => x[1] >= 0);
    let hero = -1;
    if (cand.length && box.closest(".pane-list") && !box.closest(".sp-compact")) {
      cand.sort((a, b) => b[1] - a[1]);
      const pick = FX.learn ? FX.learn.stable(mod, "hero", doorKey(doors[cand[0][0]]), cand.map(([i, s]) => [doorKey(doors[i]), s])) : doorKey(doors[cand[0][0]]);
      hero = doors.findIndex((d) => doorKey(d) === pick);
    }
    // gjendja e çdo dere: e gjerë kur titulli/përshkrimi e kërkon (A) ose kur përdoret shumë (C)
    const spans = doors.map((d, i) => {
      if (i === hero) return cols;
      const t = (d.querySelector("b") || {}).textContent || "", s = (d.querySelector("small") || {}).textContent || "";
      let span = 1;
      if (t.length > 24 || s.length > 64) span = 2;
      if (sc[i] >= (FX.learnCfg ? FX.learnCfg.wide || 48 : 48) && cols > 1) span = 2;
      return Math.min(span, cols);
    });
    // paketimi pa vrima, në rendin origjinal: nëse një derë s'hyn në rresht, e para e rreshtit zgjerohet
    let rowStart = 0, used = 0;
    for (let i = 0; i < doors.length; i++) {
      if (used + spans[i] > cols) { spans[rowStart + (i - rowStart) - 1] += cols - used; rowStart = i; used = 0; }
      used += spans[i];
      if (used === cols) { rowStart = i + 1; used = 0; }
    }
    if (used && used < cols) spans[doors.length - 1] += cols - used;
    doors.forEach((d, i) => {
      d.classList.remove("fx-c", "fx-w");
      d.style.gridColumn = spans[i] > 1 ? `span ${spans[i]}` : "";
      d.classList.add(spans[i] >= 2 ? "fx-w" : "fx-c");
      d.dataset.fxKey = doorKey(d);
    });
    if (hero >= 0) heroDoor(doors[hero], G[doorKey(doors[hero])]);
    // korrigjimi: fjalë që nuk hyjnë → derë e gjerë; pastaj variant tjetër (rresht) — kurrë tekst i prerë
    requestAnimationFrame(() => doors.forEach((d) => {
      if (d.classList.contains("fx-h")) return;
      const b = d.querySelector("b");
      if (b && !Guard.wordFits(b) && d.classList.contains("fx-c") && cols > 1) { d.classList.replace("fx-c", "fx-w"); d.style.gridColumn = "span 2"; Guard.note("fix", d, "titull i gjatë → derë e gjerë"); }
      if ([...d.querySelectorAll("b, small")].some((t) => t.scrollWidth > t.clientWidth + 1)) { d.classList.add("fx-stack"); Guard.note("fix", d, "rreshtim i ri"); }
    }));
  }
  FX.composeDoors = composeDoors;

  /* Rreshti «Sot» (.qks): kur një fjalë nuk hyn në gjysmë gjerësie, karta zgjerohet në gjithë rreshtin
     (radha mbetet e njëjtë; rreshti nuk lë vrima). Rillogaritet kur ndryshon gjerësia. */
  function composeQks(box) {
    const items = [...box.children].filter((x) => x.classList.contains("qk") && !x.classList.contains("qk-wide"));
    const cols = getComputedStyle(box).gridTemplateColumns.split(" ").filter(Boolean).length || 2;
    items.forEach((x) => { x.classList.remove("fx-qw"); x.style.gridColumn = ""; });
    if (cols < 2) return;
    const wide = items.map((x) => x.scrollWidth > x.clientWidth + 1 || [...x.querySelectorAll("b, small")].some((t) => t.scrollWidth > t.clientWidth + 1));
    let used = 0;
    items.forEach((x, i) => {
      const span = wide[i] ? cols : 1;
      if (used && used + span > cols) { const prev = items[i - 1]; prev.classList.add("fx-qw"); prev.style.gridColumn = "1 / -1"; used = 0; }
      used = (used + span) % cols;
      if (wide[i]) { x.classList.add("fx-qw"); x.style.gridColumn = "1 / -1"; Guard.note("fix", x, "fjalë e gjatë → kartë e plotë"); }
    });
    if (used) { const last = items[items.length - 1]; last.classList.add("fx-qw"); last.style.gridColumn = "1 / -1"; }
  }
  let qkW = innerWidth;
  addEventListener("resize", () => { if (Math.abs(innerWidth - qkW) < 4) return; qkW = innerWidth; $$(".qks").forEach(composeQks); });

  /* ---------- Dera e zgjeruar: koka + sythat (nën-dyert e grupit) që lindin poshtë dhe anash ----------
     Rreshti i parë mbetet i lidhur me kokën; rreshtat e tjerë lindin nga sythi sipër tyre dhe shkëputen. */
  function heroDoor(a, group) {
    const [, list] = group;
    const key = doorKey(a);
    const open = lsGet("open." + key, true) !== false;
    const div = document.createElement("div");
    div.className = a.className.replace(/\bfx-[cw]\b/g, "") + " fx-h";
    div.style.gridColumn = "1 / -1";
    div.dataset.fxKey = key;
    const hd = document.createElement("a");
    hd.className = "fx-hd"; hd.href = a.getAttribute("href");
    hd.innerHTML = a.innerHTML;
    const tog = document.createElement("button");
    tog.type = "button"; tog.className = "fx-tog"; tog.setAttribute("aria-expanded", String(open));
    tog.setAttribute("aria-label", open ? "Mbyll përmbajtjen" : "Shfaq përmbajtjen");
    tog.innerHTML = `<svg viewBox="0 0 24 24"><path d="M6 9.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const subs = document.createElement("div");
    subs.className = "fx-subs"; subs.id = "fxs-" + key;
    tog.setAttribute("aria-controls", subs.id);
    const icon = (id) => `<svg><use href="#i-${id}"/></svg>`;
    subs.innerHTML = list.map(([k, ic, t]) => `<a class="fx-sub" href="#/${k}"><i>${icon(ic)}</i><span>${t.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]))}</span></a>`).join("");
    if (!open) subs.hidden = true;
    div.append(hd, tog, subs);
    a.replaceWith(div);
    const H = new Emerge(div, { head: hd, box: subs, item: ".fx-sub", open, arrive: false });
    tog.addEventListener("click", () => {
      const now = tog.getAttribute("aria-expanded") !== "true";
      tog.setAttribute("aria-expanded", String(now)); tog.setAttribute("aria-label", now ? "Mbyll përmbajtjen" : "Shfaq përmbajtjen");
      lsSet("open." + key, now);
      if (FX.learn) FX.learn.pref("lexo", key, now ? 1 : -1);
      H.toggle(now);
    });
    return div;
  }

  /* ---------- Emerge: si lindin elementet (sipas videos referencë, frame pas frame) ----------
     1. farë: pikë xhami në buzën e burimit (koka, ose elementi para tij);
     2. kontur: pika rritet në formën e elementit si kontur transparent me buzë drite, e lidhur me qafë me burimin;
     3. motra anash lind nga ana e elementit të mëparshëm, qafa hollohet dhe këputet;
     4. materiali (sfondi origjinal i elementit) derdhet brenda konturit me front të ndritshëm; përmbajtja shfaqet me frontin;
     5. pika e radhës varet nga buza e poshtme dhe bëhet elementi tjetër.
     Mbyllja është e njëjta kohë mbrapsht: materiali tërhiqet, konturi tkurret dhe shkrihet në burim.
     Koha drejtohet nga shpejtësi me sustë: ndërprerja ruan pozicionin dhe shpejtësinë, pa rinisje. */
  const MATS = ".door, .qk, .kn-cta, .card, .set-sec, .news-card, .note-card, .tile, .gzc, .list-item, .site-link, .today-card, .fast-card, .hub-card";
  function pourPath(x, y, w, h, r, b) {
    const a = Math.min(r * 1.2, w / 2, h / 2), k = a * 0.64, X = x + w, Y = y + h, sY = Math.max(y + a, Y - b);
    return `M${f1(x + a)} ${f1(y)}H${f1(X - a)}C${f1(X - a + k)} ${f1(y)} ${f1(X)} ${f1(y + a - k)} ${f1(X)} ${f1(y + a)}V${f1(sY)}` +
      `C${f1(X)} ${f1(sY + b * 0.9)} ${f1(X - w * 0.22)} ${f1(Y + b * 0.25)} ${f1(x + w / 2)} ${f1(Y + b * 0.25)}` +
      `C${f1(x + w * 0.22)} ${f1(Y + b * 0.25)} ${f1(x)} ${f1(sY + b * 0.9)} ${f1(x)} ${f1(sY)}V${f1(y + a)}C${f1(x)} ${f1(y + a - k)} ${f1(x + a - k)} ${f1(y)} ${f1(x + a)} ${f1(y)}Z`;
  }
  let emUid = 0;
  class Emerge {
    /* o: head (elementi burim) ose origin {x,y}; box; item (selektor ose listë); fixed (shtresë mbi ekran, për hyrjen në faqe);
       once (pas formimit hiqet çdo gjurmë); rate (shpejtësia), space (afërsia në zinxhir) */
    constructor(el, o) {
      this.el = el; this.hd = o.head || null; this.origin = o.origin || null; this.box = o.box || el; this.sel = o.item;
      this.rate = o.rate || 1.2; this.space = o.space || 1; this.once = !!o.once; this.fixed = !!o.fixed;
      const sv = svgEl("svg", { class: "fx-em " + (this.fixed ? "fx-em-fixed" : "fx-em-skin"), "aria-hidden": "true", focusable: "false" });
      const defs = svgEl("defs"), g = svgEl("g");
      sv.append(defs, g);
      (this.fixed ? document.body : el).append(sv);
      this.skin = { svg: sv, defs, g, id: "fxe" + ++emUid };
      this.T = 0; this.v = 0; this.dir = 0; this.total = 1; this.items = []; this.running = false; this.speed = 0; this.dead = false;
      if (this.fixed) {
        this.onScroll = () => { if (!this.dead) { this.measure(); this.draw(); } };
        addEventListener("scroll", this.onScroll, { passive: true, capture: true });
      } else {
        this.ro = new ResizeObserver(() => { if (!this.box.hidden && this.items.length) { this.measure(); this.draw(); } });
        this.ro.observe(el);
      }
      this.open = !!o.open;
      if (this.open) {
        this.prepare();
        if (o.arrive && !FX.reduced()) { this.T = 0; this.draw(); requestAnimationFrame(() => this.go(1)); }
        else { this.T = this.total; this.draw(); if (this.once) this.stop(); }
      } else this.box.hidden = true;
    }
    prepare() { this.box.hidden = false; this.build(); this.measure(); }
    build() {
      this.skin.g.replaceChildren(); this.skin.defs.replaceChildren();
      const list = Array.isArray(this.sel) ? this.sel : $$(this.sel, this.box);
      this.items = list.filter((x) => !x.hidden && x.isConnected).map((el, i) => {
        const id = `${this.skin.id}-${i}`;
        // qafa: e njëjta lëndë si karta, e dukshme vetëm në hapësirën mes burimit dhe kartës
        const cp = svgEl("clipPath", { id: id + "c" }), cr = svgEl("rect", { x: "0", y: "0", width: "0", height: "0" });
        cp.append(cr); this.skin.defs.append(cp);
        const neck = svgEl("path", { class: "fx-em-neck", "clip-path": `url(#${id}c)` });
        const mat = el.matches(MATS + ", .fx-cl, .fx-cl-head, .fx-sub, .fx-h, .jr-card, .nt-b, .fb-book");
        if (mat) this.skin.g.append(neck);
        const W = el.offsetWidth, Hh = el.offsetHeight, ar = W / Math.max(1, Hh), big = W * Hh > 90000;
        const mode = el.matches(".jr-card, .nt-b, .list-item, .fx-sub, .site-link, .saint-chip, .today-read, .hub-h") || (ar > 3.2 && Hh < 90) ? "pill"
          : el.matches(".qk, .tile, .medal, .fb-book") || (ar > 0.7 && ar < 1.45) ? "bloom"
          : W > 280 && Hh > 110 ? "pour" : "bud";
        const ico = mode === "bloom" ? el.querySelector(".dm, .jr-ic, .fb-cover i, svg, img") : null;
        return { el, i, neck, cr, mat, big, mode, ico, st: { on: true } };
      });
    }
    measure() {
      const B = this.fixed ? { left: 0, top: 0, width: innerWidth, height: innerHeight } : this.el.getBoundingClientRect(); this.B = B;
      const rel = (r) => ({ x: r.left - B.left, y: r.top - B.top, w: r.width, h: r.height });
      if (this.hd) {
        this.H = rel(this.hd.getBoundingClientRect());
        this.H.r = Math.min(parseFloat(getComputedStyle(this.hd).borderTopLeftRadius) || 22, this.H.h / 2);
      } else { const O = this.origin || { x: innerWidth / 2, y: 0 }; this.H = { x: O.x - B.left - 14, y: O.y - B.top - 14, w: 28, h: 28, r: 14 }; }
      this.items.forEach((it) => {
        const r = rel(it.el.getBoundingClientRect());
        r.r = Math.min(parseFloat(getComputedStyle(it.el).borderTopLeftRadius) || 0, r.h / 2, r.w / 2);
        if (r.r < 6) r.r = Math.min(14, r.h / 2, r.w / 2);
        it.R = r;
        if (it.ico && it.ico.isConnected) { const q = it.ico.getBoundingClientRect(); it.c = { x: q.left - B.left + q.width / 2, y: q.top - B.top + q.height / 2 }; }
        else it.c = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
      });
      this.relate();
      this.skin.svg.setAttribute("viewBox", `0 0 ${f1(B.width)} ${f1(B.height)}`);
    }
    // burimi i secilit: elementi para tij në të njëjtin rresht (lind anash), ose ai sipër me mbivendosjen më të madhe, ose koka
    relate() {
      const rows = [], sp = this.space;
      this.items.forEach((it) => { let row = rows.find((r) => Math.abs(r.y - it.R.y) < 8); if (!row) rows.push((row = { y: it.R.y, list: [] })); row.list.push(it); });
      rows.sort((p, q) => p.y - q.y); rows.forEach((r) => r.list.sort((p, q) => p.R.x - q.R.x));
      let end = 0;
      rows.forEach((row, ri) => row.list.forEach((it, j) => {
        if (j > 0) { it.src = row.list[j - 1]; it.dir = "right"; it.s = it.src.s + 0.34 * sp; }
        else if (ri > 0) {
          let best = rows[ri - 1].list[0], ov = -1e9;
          rows[ri - 1].list.forEach((q) => { const o = Math.min(it.R.x + it.R.w, q.R.x + q.R.w) - Math.max(it.R.x, q.R.x); if (o > ov) { ov = o; best = q; } });
          it.src = best; it.dir = "down"; it.s = best.s + 0.44 * sp;
        } else { it.src = null; it.dir = "down"; it.s = 0; }
        end = Math.max(end, it.s);
      }));
      if (end > 1.7) { const k = 1.7 / end; this.items.forEach((it) => { it.s *= k; }); end = 1.7; }
      this.total = end + 1;
    }
    clearItem(it) {
      it.neck.setAttribute("d", "");
      const e = it.el.style; e.clipPath = ""; e.webkitClipPath = ""; e.webkitMaskImage = ""; e.maskImage = ""; e.filter = ""; e.visibility = "";
    }
    /* Çdo kartë: pikë në buzën e burimit → rritet si lëng (së pari në trashësi, pastaj në gjatësi), e lidhur me burimin
       me qafë nga e njëjta lëndë → qafa hollohet dhe këputet → forma mbush kartën dhe përmbajtja qartësohet.
       Karta e vërtetë shfaqet brenda formës (clip-path), kështu teksti dhe ikonat nuk deformohen kurrë. */
    draw() {
      for (const it of this.items) {
        const R0 = it.R; if (!R0) continue;
        const u = clamp(this.T - it.s, 0, 1), e = it.el.style;
        const S = it.src ? it.src.cur || it.src.R : this.H;
        if (u <= 0.001) { it.cur = null; it.neck.setAttribute("d", ""); e.clipPath = e.webkitClipPath = "inset(50%)"; e.visibility = "hidden"; e.filter = ""; continue; }
        if (u >= 0.999) { it.cur = R0; this.clearItem(it); continue; }
        e.visibility = "";
        let sx, sy;
        if (it.dir === "right") { sx = S.x + S.w; sy = clamp(R0.y + R0.h / 2, S.y + 12, S.y + S.h - 12); }
        else { sx = clamp(R0.x + R0.w / 2, S.x + 18, S.x + S.w - 18); sy = S.y + S.h; }
        const seed = 14, X1 = R0.x + R0.w, Y1 = R0.y + R0.h;
        let cur, custom = null, neck = true;
        const mode = it.dir === "right" ? "bud" : it.mode;
        if (mode === "pill") {
          // pika bëhet rreth te fillimi i rreshtit, pastaj zgjatet në kapsulë; qoshet qetësohen në fund
          const hh = lerp(seed, R0.h, sm(0, 0.36, u)), ww = lerp(hh, R0.w, sm(0.22, 0.78, u));
          const cy = lerp(sy + hh / 2, R0.y + R0.h / 2, sm(0, 0.42, u));
          cur = { x: R0.x, y: cy - hh / 2, w: Math.max(hh, ww), h: hh, r: lerp(hh / 2, Math.max(R0.r, 8), sm(0.78, 0.98, u)) };
        } else if (mode === "bloom") {
          // rreth që lulëzon nga medaljoni dhe mbush kartën (rrethi → katror i butë)
          const c = it.c, far = Math.max(Math.hypot(c.x - R0.x, c.y - R0.y), Math.hypot(X1 - c.x, c.y - R0.y), Math.hypot(c.x - R0.x, Y1 - c.y), Math.hypot(X1 - c.x, Y1 - c.y));
          const rho = lerp(seed / 2, far, sm(0.04, 0.88, u));
          const x0 = Math.max(R0.x, c.x - rho), y0 = Math.max(R0.y, c.y - rho), x1 = Math.min(X1, c.x + rho), y1 = Math.min(Y1, c.y + rho);
          const w = x1 - x0, h = y1 - y0;
          cur = { x: x0, y: y0, w, h, r: lerp(Math.min(rho, w / 2, h / 2), Math.max(R0.r, 10), sm(0.5, 0.92, u)) };
        } else if (mode === "pour") {
          // lëngu derdhet nga buza e sipërme: gjerësia vjen e para, buza e poshtme fryhet si pikë dhe qetësohet
          const ww = lerp(R0.w * 0.55, R0.w, sm(0, 0.3, u)), hh = lerp(seed, R0.h, sm(0.04, 0.86, u));
          cur = { x: R0.x + (R0.w - ww) / 2, y: R0.y, w: ww, h: hh, r: Math.max(R0.r, 10) };
          const bulge = Math.min(26, hh * 0.35) * (1 - sm(0.66, 0.95, u));
          if (bulge > 0.3) custom = pourPath(cur.x - R0.x, 0, ww, hh, cur.r, bulge);
          neck = !!it.src && it.src.R.y + it.src.R.h <= R0.y + 2;
        } else {
          const gh = sm(0.0, 0.5, u), gw = sm(0.08, 0.7, u), gp = sm(0.0, 0.6, u);
          const w = lerp(seed, R0.w, gw), h = lerp(seed, R0.h, gh);
          const cx = lerp(sx + (it.dir === "right" ? seed / 2 : 0), R0.x + R0.w / 2, gp);
          const cy = lerp(sy + (it.dir === "down" ? seed / 2 : 0), R0.y + R0.h / 2, gp);
          cur = { x: cx - w / 2, y: cy - h / 2, w, h, r: Math.min(Math.max(R0.r, 10), w / 2, h / 2) };
        }
        it.cur = cur;
        let hw = 0;
        if (neck && (it.src || this.hd)) {
          const gap = Math.max(0, it.dir === "right" ? cur.x - (S.x + S.w) : cur.y - (S.y + S.h));
          hw = waist(it.st, gap, Math.min(cur.w, cur.h, (it.dir === "right" ? S.h : S.w) * 0.5), this.speed, "bridged", 40);
          hw *= 1 - sm(0.36, 0.66, u); if (hw < 0.4) hw = 0;
        }
        // forma në koordinatat e kartës; në fund zgjerohet që të dalë edhe hija pa kërcim
        const pad = 30 * sm(0.84, 1, u);
        let cp;
        if (custom && pad <= 0.2) cp = custom;
        else {
          const C2 = pad > 0.2 ? { x: cur.x - pad, y: cur.y - pad, w: cur.w + 2 * pad, h: cur.h + 2 * pad, r: cur.r + pad } : cur;
          const sh = (r) => ({ x: r.x - R0.x, y: r.y - R0.y, w: r.w, h: r.h, r: r.r });
          cp = bud(it.dir, sh(S), sh(C2), hw).fill;
        }
        e.clipPath = e.webkitClipPath = `path('${cp}')`;
        if (it.mat && hw > 0) {
          it.neck.setAttribute("d", bud(it.dir, S, cur, hw).fill);
          if (it.dir === "right") {
            const x0 = S.x + S.w - 3;
            it.cr.setAttribute("x", f1(x0)); it.cr.setAttribute("width", f1(Math.max(1, cur.x + 4 - x0)));
            it.cr.setAttribute("y", f1(Math.min(S.y, cur.y) - 12)); it.cr.setAttribute("height", f1(Math.max(S.y + S.h, cur.y + cur.h) - Math.min(S.y, cur.y) + 24));
          } else {
            const y0 = S.y + S.h - 3, xa = Math.min(S.x, cur.x) - 12;
            it.cr.setAttribute("y", f1(y0)); it.cr.setAttribute("height", f1(Math.max(1, cur.y + 4 - y0)));
            it.cr.setAttribute("x", f1(xa)); it.cr.setAttribute("width", f1(Math.max(S.x + S.w, cur.x + cur.w) + 12 - xa));
          }
        } else it.neck.setAttribute("d", "");
        if (!it.big) { const bl = 5 * (1 - sm(0.4, 0.97, u)); e.filter = bl > 0.15 ? `blur(${bl.toFixed(2)}px)` : ""; }
      }
    }
    go(dirn) {
      this.dir = dirn ? 1 : -1;
      if (FX.reduced()) { this.T = this.dir > 0 ? this.total : 0; this.draw(); this.finish(); return; }
      if (this.running) return;
      this.running = true;
      const vs = new Spring(this.v, { k: 120, c: 22 });   // nis butë, si lëng që merr hov
      Clock.add((dt) => {
        if (this.dead) { this.running = false; return false; }
        vs.to(this.dir * (this.dir > 0 ? this.rate : this.rate * 1.2)); vs.step(dt); this.v = vs.x;
        const prev = this.T;
        this.T = clamp(this.T + (this.v * dt) / 1000, 0, this.total);
        this.speed = (Math.abs(this.T - prev) / Math.max(dt, 1)) * 1000 * 140;
        this.draw();
        if ((this.dir > 0 && this.T >= this.total) || (this.dir < 0 && this.T <= 0)) { this.v = 0; vs.set(0); this.running = false; this.finish(); return false; }
        return true;
      });
    }
    finish() {
      if (this.once && this.dir > 0) { this.stop(); return; }
      if (this.dir < 0 && this.T <= 0) {
        const fl = FLIP.first(this.el);
        this.box.hidden = true;
        this.items.forEach((it) => this.clearItem(it));
        fl.play();
      }
    }
    stop() {
      this.dead = true;
      this.items.forEach((it) => this.clearItem(it));
      if (this.onScroll) removeEventListener("scroll", this.onScroll, { capture: true });
      if (this.ro) this.ro.disconnect();
      this.skin.svg.remove();
    }
    toggle(open) {
      this.open = open;
      if (open && this.box.hidden) {
        const fl = FLIP.first(this.el);
        this.box.hidden = false; this.build(); this.measure();
        this.T = 0; this.v = 0; this.draw();
        fl.play();
      }
      this.go(open ? 1 : 0);
    }
  }
  FX.Emerge = Emerge;

  /* ---------- Grupet: çdo seksion me tituj (p.sh. «Lutja» te Shpirti) bëhet një sipërfaqe e vetme;
     kur preket, dyert e tij lindin prej saj (Emerge) dhe kur preket përsëri, kthehen e shkrihen në të.
     Asgjë nuk lëviz nga moduli i vet; renditja dhe lidhjet mbeten të njëjtat. */
  let clUid = 0;
  const CL_H = "h2.hub-h, h3.hub-h, h3.jr-sec", CL_BOX = ".doors, .jr-list, .nt-list", CL_IT = ".door, .jr-card, .nt-b";
  const itemsOf = (box) => [...box.children].filter((d) => d.matches(CL_IT) && !d.hidden);
  const titleOf = (d) => ((d.querySelector("b") || d.querySelector("span") || d).textContent || "").trim().split("\n")[0].trim();
  function clusterize(root) {
    const cands = $$(CL_BOX, root).filter((box) => {
      if (box.dataset.fxcl || box.closest(".fx-cl")) return false;
      const h = box.previousElementSibling;
      return !!h && h.matches(CL_H) && itemsOf(box).length >= 2 && !box.querySelector(".fx-h");
    });
    // një seksion i vetëm nuk mblidhet: do të fshihte gjithë përmbajtjen e faqes
    if (cands.length + $$(".fx-cl", root).length < 2) return;
    cands.forEach((box) => {
      const h = box.previousElementSibling, doors = itemsOf(box);
      box.dataset.fxcl = "1";
      const title = h.textContent.trim();
      const mod = (location.hash.split("/")[1] || "kreu").split("?")[0];
      const key = "cl." + mod + "." + title.toLowerCase().replace(/\s+/g, "-");
      const back = doors.some((d) => d.getAttribute("href") && d.getAttribute("href") === prevHash);
      const open = back || lsGet("open." + key, false) === true;
      const cl = document.createElement("section");
      cl.className = "fx-cl";
      box.id = box.id || "fxcl-" + ++clUid + "-b";
      const head = document.createElement("button");
      head.type = "button"; head.className = "fx-cl-head";
      head.setAttribute("aria-expanded", String(open)); head.setAttribute("aria-controls", box.id);
      const icoOf = (d) => d.querySelector(".dm svg, svg.jr-ic, svg, img");
      const dm = document.createElement("i"); dm.className = "dm";
      const hs = h.querySelector("svg") || icoOf(doors[0]); if (hs) dm.append(hs.cloneNode(true));
      const tx = document.createElement("span"); tx.className = "fx-cl-t";
      const b = document.createElement("b"); b.textContent = title;
      const names = doors.map(titleOf).filter(Boolean);
      const sm2 = document.createElement("small"); sm2.textContent = names.slice(0, 4).join(" · ") + (names.length > 4 ? ` · +${names.length - 4}` : "");
      tx.append(b, sm2);
      const stack = document.createElement("span"); stack.className = "fx-cl-stack"; stack.setAttribute("aria-hidden", "true");
      doors.slice(0, 4).forEach((d) => {
        const m = d.querySelector(".dm");
        if (m) { const c = m.cloneNode(true); c.classList.add("fx-cl-mini"); c.removeAttribute("id"); stack.append(c); return; }
        const ic = icoOf(d); if (!ic) return;
        const c = document.createElement("i"); c.className = "dm fx-cl-mini"; c.append(ic.cloneNode(true)); stack.append(c);
      });
      const chev = document.createElement("span"); chev.className = "fx-cl-chev"; chev.setAttribute("aria-hidden", "true");
      chev.innerHTML = `<svg viewBox="0 0 24 24"><path d="M6 9.5l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      head.append(dm, tx, stack, chev);
      h.classList.add("fx-vh");
      h.replaceWith(cl);
      cl.append(h, head, box);
      const E = new Emerge(cl, { head, box, item: CL_IT.split(", ").map((x) => ":scope > " + x).join(", "), open, arrive: false });
      head.addEventListener("click", () => {
        const now = head.getAttribute("aria-expanded") !== "true";
        head.setAttribute("aria-expanded", String(now));
        lsSet("open." + key, now);
        if (FX.learn) FX.learn.pref(mod, key, now ? 1 : -1);
        E.toggle(now);
      });
    });
  }
  FX.clusterize = clusterize;

  /* ---------- FLIP: rirrjedhje reale e fqinjëve (vetëm zhvendosje, kurrë shkallëzim i tekstit) ---------- */
  const FLIP = {
    first(el) {
      const box = el.parentElement, sibs = box ? [...box.children].filter((x) => x !== el) : [];
      const after = [...sibs, ...(box && box.parentElement ? [...box.parentElement.children].filter((x) => x !== box && x.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_PRECEDING) : [])];
      const first = new Map(after.map((x) => [x, x.getBoundingClientRect()]));
      return {
        play() {
          const moves = [];
          first.forEach((r0, x) => { const r1 = x.getBoundingClientRect(); const dx = r0.left - r1.left, dy = r0.top - r1.top; if (Math.abs(dx) + Math.abs(dy) > 0.5) moves.push({ x, sx: new Spring(dx, { k: 420, c: 40 }), sy: new Spring(dy, { k: 420, c: 40 }) }); });   // fqinjët lirojnë vendin para se të shfaqet përmbajtja e re
          if (!moves.length) return;
          moves.forEach((m) => { m.sx.to(0); m.sy.to(0); m.x.style.transform = `translate3d(${m.sx.x}px,${m.sy.x}px,0)`; });
          Clock.add((dt) => {
            let busy = false;
            moves.forEach((m) => { const a = m.sx.step(dt), b = m.sy.step(dt); busy = busy || !a || !b; m.x.style.transform = a && b ? "" : `translate3d(${m.sx.x.toFixed(2)}px,${m.sy.x.toFixed(2)}px,0)`; });
            return busy;
          });
        },
      };
    },
  };
  FX.flip = FLIP;

  /* ---------- Kalendari: buza e kartës bëhet valë e butë rreth medaljonit (si buza rreth butonit në videon referencë).
     Medaljoni ngrihet nga brenda kartës dhe e shtyn sipërfaqen lart; kur shtypet, ulet dhe valët ndjekin me elasticitet. */
  function waveCard(x, y0, w, h, r, cx, A, sl, sr) {
    const E = (t) => y0 - A * Math.exp(-(((t - cx) / (t < cx ? sl : sr)) ** 2));
    const dE = (t) => (E(t + 0.5) - E(t - 0.5));
    const a = Math.min(r * 1.2, w / 2, h / 2), k = a * 0.64, X = x + w, Y = y0 + h;
    const pts = []; const n = Math.max(8, Math.round((w - 2 * a) / 6));
    for (let i = 0; i <= n; i++) { const t = x + a + ((w - 2 * a) * i) / n; pts.push([t, E(t)]); }
    const L = pts[0], Rt = pts[pts.length - 1];
    let d = `M${f1(x)} ${f1(L[1] + a)}C${f1(x)} ${f1(L[1] + a - k)} ${f1(L[0] - k)} ${f1(L[1] - dE(L[0]) * k)} ${f1(L[0])} ${f1(L[1])}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
    }
    d += `C${f1(Rt[0] + k)} ${f1(Rt[1] + dE(Rt[0]) * k)} ${f1(X)} ${f1(Rt[1] + a - k)} ${f1(X)} ${f1(Rt[1] + a)}`;
    d += `V${f1(Y - a)}C${f1(X)} ${f1(Y - a + k)} ${f1(X - a + k)} ${f1(Y)} ${f1(X - a)} ${f1(Y)}H${f1(x + a)}C${f1(x + a - k)} ${f1(Y)} ${f1(x)} ${f1(Y - a + k)} ${f1(x)} ${f1(Y - a)}Z`;
    return d;
  }
  FX.waveCard = waveCard;
  function nestCard(card) {
    if (card.dataset.fxn) return;
    const med = $(".dm", card); if (!med) return;
    card.dataset.fxn = "1"; card.classList.add("fx-nest");
    const skin = makeSkin(card, "fx-nest-skin");
    const path = svgEl("path", { class: "fx-mat" }), rim = svgEl("path", { class: "fx-rim", fill: "none" });
    skin.gf.append(path); skin.gs.append(rim);
    const rise = new Spring(0, { k: 165, c: 19 });   // pak elasticitet: sipërfaqja «lëkundet» një herë dhe qetësohet
    let G = null, busy = false;
    const measure = () => {
      const W = card.offsetWidth, Hh = card.offsetHeight;
      const mc = med.offsetTop + med.offsetHeight / 2, rc = med.offsetWidth / 2 + 6;
      G = { w: W, h: Hh, cx: med.offsetLeft + med.offsetWidth / 2, cy: mc, rc, y0: mc + 6 };
      skin.svg.setAttribute("viewBox", `0 0 ${f1(W)} ${f1(Hh)}`);
      draw();
    };
    const draw = () => {
      if (!G) return;
      const r = rise.x, drop = (1 - r) * (G.rc + 10), cyc = G.cy + drop;
      const A = Math.max(0, G.y0 - cyc + G.rc + 5);
      const d = waveCard(0, G.y0, G.w, G.h - G.y0, 22, G.cx, A, G.rc * 1.3, G.rc * 1.75);
      path.setAttribute("d", d); rim.setAttribute("d", d);
      med.style.transform = drop > 0.05 ? `translate3d(0,${drop.toFixed(2)}px,0)` : "";
      med.style.opacity = sm(0, 0.35, r).toFixed(3);
    };
    const play = (to) => { rise.to(to); if (busy) return; busy = true; Clock.add((dt) => { const done = rise.step(dt); draw(); if (done) busy = false; return !done; }); };
    new ResizeObserver(measure).observe(card);
    measure();
    if (FX.reduced()) { rise.set(1); draw(); } else setTimeout(() => play(1), 140 * Clock.factor);
    // prekja: medaljoni zhytet pak dhe vala ulet; lëshimi e ngre përsëri
    card.addEventListener("pointerdown", () => play(0.72), { passive: true });
    const up = () => play(1);
    card.addEventListener("pointerup", up, { passive: true }); card.addEventListener("pointercancel", up, { passive: true }); card.addEventListener("pointerleave", up, { passive: true });
  }

  /* ---------- Panelet e lëngshme nga buza (të gjitha .sheet ekzistuese) ----------
     Paneli lind si menisk nga buza e poshtme; dialogët në mes lindin nga kontrolli që i hapi.
     Mbyllja: një kopje pa prekje e përmbajtjes tkurret mbrapsht në buzë (morfogjeneza e kundërt). */
  let lastTap = null;
  document.addEventListener("pointerdown", (e) => { const t = e.target.closest && e.target.closest("button, a, [role=button]"); if (t) { const r = t.getBoundingClientRect(); lastTap = { x: r.left, y: r.top, w: r.width, h: r.height, r: Math.min(r.height / 2, 22), at: Date.now(), el: t }; } }, { capture: true, passive: true });
  const live = new Map();
  function sheetOpen(sh) {
    const card = $(".sheet-card", sh);
    if (!card || live.has(sh)) return;
    const st = { sh, card, p: new Spring(0, { k: 230, c: 30 }), pw: new Spring(0, { k: 300, c: 34 }) };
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
      st.S = rectSprings(o, { k: 240, c: 30 });
      st.S.y.k = 290; st.S.h.k = 215;
      RECT.forEach((k) => st.S[k].to(st.R[k]));
    } else if (src) { st.ox = src.x + src.w / 2; st.ow = src.w; }
    st.p.to(1); st.pw.to(1);
    card.style.setProperty("--fx-c", "0");
    Clock.add((dt) => {
      const a = st.p.step(dt), b = st.pw.step(dt);
      let c = true; if (st.S) { RECT.forEach((k) => { st.S[k].to(st.R[k]); c = st.S[k].step(dt) && c; }); }
      drawSheet(st);
      return !(a && b && c) && live.has(sh);
    });
  }
  function drawSheet(st) {
    const p = st.p.x, W = innerWidth, H = innerHeight;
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
    const p = new Spring(st.p.x, { k: 300, c: 36 }); p.to(0);
    const S = st.S;
    // mbyllja: kthehet te burimi nga lindi (nëse ekziston ende), përndryshe te prekja e fundit
    let back = null;
    if (S && st.src && st.src.el.isConnected) { const b = st.src.el.getBoundingClientRect(); if (b.width) back = { x: b.left, y: b.top, w: b.width, h: b.height, r: st.src.el.matches(".disc, .radio-pill, .icon-btn, .rail-btn") ? Math.min(b.width, b.height) / 2 : st.src.r }; }
    if (!back && lastTap && Date.now() - lastTap.at < 3000 && !st.edge) back = lastTap;
    if (S && back) RECT.forEach((k) => S[k].to(back[k]));
    Clock.add((dt) => {
      const done = p.step(dt);
      let sdone = true; if (S) RECT.forEach((k) => { sdone = S[k].step(dt) && sdone; });
      const W = innerWidth, H = innerHeight; skin.svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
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
  const XFER_SEL = ".door, .fx-hd, .fx-sub, .qk, .kn-cta, .tile, .gzc, .hub-card, .set-link";
  const Xfer = { el: null, path: null, S: null, a: null, pending: null };
  // çdo lidhje brenda aplikacionit që ka sipërfaqe (kartë, rresht, buton me ikonë) bëhet burim i kalimit
  const NOX = ".nav, .feed, .back-btn, .seg, .sheet, [data-noxfer]";
  const hostOf = (a) => {
    if (!a || a.closest(NOX)) return null;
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
    const a = e.target.closest && e.target.closest("a[href^='#/']");
    const host = hostOf(a);
    if (!host || FX.reduced() || FX.q < 1) return;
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
    const SEL = ".door, .qk, .card, .news-card, .tile, .jr-card, .nt-b, .list-item, .today-card, .fast-card, .hub-card, .fx-cl-head, .set-sec, .gzc, .site-link, .kn-cta";
    const NO = ".feed, .sheet, .seg, .kn-strip, .kn-hs, .nav, .fx-em-busy";
    const last = new WeakMap(), sp = new Map();
    let list = [], listSc = null, listAt = 0, run = false;
    const collect = (sc) => {
      const now = performance.now();
      if (sc !== listSc || now - listAt > 500) { listSc = sc; listAt = now; list = $$(SEL, sc === document.scrollingElement ? document : sc).filter((el) => !el.closest(NO)); }
      return list;
    };
    const tick = (dt) => {
      sp.forEach((s, el) => {
        const done = s.step(dt);
        if (s.x > 16) s.x = 16; else if (s.x < -16) s.x = -16;
        el.style.translate = done || !el.isConnected ? "" : `0 ${s.x.toFixed(2)}px`;
        if (done || !el.isConnected) sp.delete(el);
      });
      if (!sp.size) { run = false; return false; }
      return true;
    };
    addEventListener("scroll", (e) => {
      if (!R.classList.contains("fx") || FX.reduced() || R.classList.contains("fx-calm") || FX.q < 1) return;
      const sc = e.target === document ? document.scrollingElement : e.target;
      if (!(sc instanceof Element) || sc.closest(NO)) return;
      const now = performance.now(), y = sc.scrollTop, pr = last.get(sc); last.set(sc, { y, t: now });
      if (!pr || now - pr.t > 100) return;
      const v = clamp((y - pr.y) / Math.max(6, now - pr.t), -4, 4);
      if (Math.abs(v) < 0.04) return;
      const H = innerHeight;
      collect(sc).forEach((el) => {
        const r = el.getBoundingClientRect(); if (!r.height || r.bottom < -60 || r.top > H + 60) return;
        const k = clamp((r.top + r.height / 2) / H, 0, 1), lag = v > 0 ? 0.25 + 0.75 * k : 1 - 0.75 * k;
        let s = sp.get(el); if (!s) sp.set(el, (s = new Spring(0, { k: 150, c: 17 })));
        s.v += v * lag * 22;   // kartat mbeten pak pas lëvizjes dhe bashkohen përsëri me elasticitet
      });
      if (!run && sp.size) { run = true; Clock.add(tick); }
    }, { passive: true, capture: true });
    return { get busy() { return sp.size; } };
  })();
  FX.scrollFlow = ScrollFlow;

  function reveal(root, origin) {
    if (!root || FX.reduced() || R.classList.contains("fx-calm")) return;
    if (root.__fxEm) { root.__fxEm.stop(); root.__fxEm = null; }
    const vis = [];
    const take = (el) => {
      if (el.matches("svg, script, style, template, .fx-vh, [hidden]")) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight || r.width < 2 || r.height < 2) return;
      vis.push(el);
    };
    [...root.children].forEach((el) => { if (el.matches(".doors, .qks")) [...el.children].forEach(take); else take(el); });
    if (!vis.length) return;
    const o = origin ? { x: origin.x, y: origin.y } : { x: innerWidth / 2, y: 0 };
    root.__fxEm = new Emerge(root, { item: vis.slice(0, 14), origin: o, fixed: true, once: true, rate: 1.75, space: 0.6, open: true, arrive: true });
  }

  FX.reveal = reveal;

  /* ---------- Kthimi: faqja tkurret mbrapsht në derën nga erdhi ---------- */
  function backXfer(fromHash) {
    if (!fromHash || FX.reduced() || FX.q < 1) return false;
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
      if (!ICON_RX.test(src || "")) return;
      el.dataset.fxp = "1";
      el.style.backgroundSize = "contain"; el.style.backgroundRepeat = "no-repeat"; el.style.backgroundPosition = "center";
      const url = el.dataset.ic || (/url\(["']?([^"')]+)/.exec(el.style.backgroundImage) || [])[1];
      if (FX.palette && url) FX.palette(url).then((p) => { if (p) el.style.backgroundColor = p.k; });
    });
    $$("img", root).forEach((im) => {
      if (im.dataset.fxp || !ICON_RX.test(im.getAttribute("src") || im.dataset.src || "")) return;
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
      [$(".pane-list"), $(".pane-main")].forEach((p) => { if (!p) return; try { protectIcons(p); tintCards(p); $$(".doors", p).forEach(composeDoors); $$(".qk-wide", p).forEach(nestCard); $$(".qks", p).forEach(composeQks); clusterize(p); unclip(p); } catch (e) { /* */ } });
    });
  });
  /* Vetëkorrigjimi i tekstit: asnjë fjali e prerë me «…» ose e fshehur. Teksti që nuk hyn në një rresht
     kalon natyrshëm në disa rreshta (sipërfaqja rritet sipas tij). Miniaturat dekorative përjashtohen. */
  const UNCLIP_SKIP = ".feed, .gzc-paper, .fx-skin, .seg, .nav, input, textarea, select, [aria-hidden='true']";
  function unclip(root) {
    // tekstet e gjata të leximit nuk kanë «…»; kontrolli bëhet vetëm në faqet me kartë (kosto e ulët)
    if (root.getElementsByTagName("*").length > 2500) return;
    const els = root.querySelectorAll("small, span, b, strong, em, p, h1, h2, h3, h4, a, label, i, div");
    for (const el of els) {
      if (el.dataset.fxu || !el.clientWidth || el.scrollWidth <= el.clientWidth + 1) continue;
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 2)) continue;
      if (el.closest(UNCLIP_SKIP)) continue;
      const cs = getComputedStyle(el);
      if (!(cs.textOverflow === "ellipsis" || ((cs.overflowX === "hidden" || cs.overflowX === "clip") && cs.whiteSpace.includes("nowrap")))) continue;
      el.dataset.fxu = "1";
      el.style.whiteSpace = "normal"; el.style.textOverflow = "clip"; el.style.overflow = "visible"; el.style.webkitLineClamp = "unset";
      Guard.note("fix", el, "tekst i prerë → disa rreshta");
    }
  }
  FX.unclip = unclip;
  [$(".pane-list"), $(".pane-main")].forEach((p) => p && panesMO.observe(p, { childList: true, subtree: true }));
  // lutja, numëruesit, frymëmarrja dhe leximi i shenjtë: sipërfaqe të qeta, pa lëvizje dekorative
  const CALM_RX = /^#\/(komboskini|frymemarrja|lutja|kandili|kendi-lutjes|rrefimi|shqyrtimi|kungimi|kisha-lutjet|read|psaltiri\/|bibla\/|libri\/|lexime\/|sherbesat\/|kathizma|akathist|kanonet\/)/;
  FX.arrive = (hash, view) => {
    const pane = $(".pane-list"), main = $(".pane-main");
    R.classList.toggle("fx-calm", CALM_RX.test(hash || ""));
    [pane, main].forEach((p) => { try { protectIcons(p); tintCards(p); } catch (e) { /* */ } });
    // kompozimi para shfaqjes: maten dhe korrigjohen dyert, pastaj fillon lëvizja
    [pane, main].forEach((p) => { if (!p) return; $$(".doors", p).forEach(composeDoors); $$(".qk-wide", p).forEach(nestCard); $$(".qks", p).forEach(composeQks); try { clusterize(p); unclip(p); } catch (e) { /* */ } });
    let origin = null;
    if (Xfer.pending) {   // dera u bë faqe: sipërfaqja tretet ndërsa përmbajtja shfaqet nga origjina
      origin = Xfer.pending.origin; Xfer.pending = null;
      setTimeout(() => { Xfer.a.to(0); xferRun(); }, 60);
    } else if (view !== "feed") {
      // kthimi: pritet rikthimi i pozicionit të leximit, pastaj faqja tkurret në derën nga erdhi
      const ph = prevHash;
      requestAnimationFrame(() => requestAnimationFrame(() => backXfer(ph)));
    }
    if (view !== "feed") { reveal(pane, origin); if (main && main.textContent.trim()) reveal(main, origin); }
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
    new MutationObserver(() => go(false)).observe(nav, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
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
    const t0 = performance.now(), MIN = 2300;
    let sp = null, ready = false, owned = false, gone = false;
    const later = () => { if (!owned || gone || !ready) return; gone = true; setTimeout(exit, Math.max(0, MIN * Clock.factor - (performance.now() - t0))); };
    function exit() {
      if (!sp || !sp.isConnected) return;
      sp.style.pointerEvents = "none";
      if (FX.reduced()) { sp.style.transition = "opacity .35s"; sp.style.opacity = "0"; setTimeout(() => sp.remove(), 420); return; }
      const W = innerWidth, H = innerHeight;
      const t = Nav && Nav.target(), nr = Nav && Nav.nav.getBoundingClientRect();
      const to = t && nr && nr.width ? { x: nr.left + t.l, y: nr.top + t.t, w: t.r - t.l, h: t.b - t.t, r: (t.b - t.t) / 2 } : { x: W / 2 - 30, y: H - 60, w: 60, h: 34, r: 17 };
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
        const brand = $(".nav-brand svg"), br = brand && brand.getBoundingClientRect();
        const dst = br && br.width ? { x: br.left + br.width / 2, y: br.top + br.height / 2, s: br.height / c0.height } : { x: to.x + to.w / 2, y: to.y + to.h / 2, s: (to.h * 0.9) / c0.height };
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
          if (!C.brand && near > 0.6) C.o.to(0);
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
        setTimeout(() => { if (!gone) { gone = true; exit(); } }, 6000 * Clock.factor);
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
