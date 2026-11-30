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
  FX.bud = bud;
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
  function meniscus(W, H, L, Rr, top, p, pw) {
    const full = Rr - L, cx = (L + Rr) / 2;
    const hgt = Math.max(0, (H - top) * p);
    const w = lerp(Math.min(140, full * 0.36), full, pw);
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
      if (Guard.overflowX(d)) { d.classList.add("fx-stack"); Guard.note("fix", d, "rreshtim i ri"); }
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
    const H = new HeroAnim(div, open);
    tog.addEventListener("click", () => {
      const now = tog.getAttribute("aria-expanded") !== "true";
      tog.setAttribute("aria-expanded", String(now)); tog.setAttribute("aria-label", now ? "Mbyll përmbajtjen" : "Shfaq përmbajtjen");
      lsSet("open." + key, now);
      if (FX.learn) FX.learn.pref("lexo", key, now ? 1 : -1);
      H.toggle(now);
    });
    return div;
  }

  class HeroAnim {
    constructor(el, open) {
      this.el = el; this.hd = $(".fx-hd", el); this.subs = $(".fx-subs", el);
      this.skin = makeSkin(el, "fx-hero-skin");
      this.gFill = svgEl("g", { opacity: "1" }); this.skin.gf.append(this.gFill);
      this.headP = svgEl("path", { class: "fx-mat" });
      this.items = [];
      this.open = open;
      this.p = new Spring(0, { k: 210, c: 29 });
      this.speed = 0; this.prevX = null;
      this.ro = new ResizeObserver(() => this.measure(true));
      this.ro.observe(el);
      this.measure(false);
      this.build();
      if (open) { this.p.set(0); requestAnimationFrame(() => this.run(1, 120)); } else this.draw();
    }
    // matjet: vetëm kur ndryshon layout-i (ResizeObserver), jo në çdo frame
    measure(redraw) {
      const B = this.el.getBoundingClientRect();
      this.B = B;
      const rel = (r) => ({ x: r.left - B.left, y: r.top - B.top, w: r.width, h: r.height });
      const hr = rel(this.hd.getBoundingClientRect());
      this.head = { x: 0, y: 0, w: B.width, h: Math.max(hr.y + hr.h + 10, 60), r: 28 };
      if (!this.subs.hidden) this.rects = $$(".fx-sub", this.subs).map((s) => { const r = rel(s.getBoundingClientRect()); r.r = Math.min(r.h / 2, 22); return r; });
      else if (!this.p || this.p.x < 0.001) this.rects = [];   // gjatë tkurrjes mbahet gjeometria e fundit
      if (redraw && this.items.length) { this.relate(); this.draw(); }
    }
    build() {
      this.skin.gf.replaceChildren(this.gFill);
      this.gFill.replaceChildren();
      this.skin.gs.replaceChildren();
      this.items = $$(".fx-sub", this.subs).map((el, i) => {
        const fill = svgEl("path", { class: "fx-mat" }), stroke = svgEl("path", { class: "fx-rim", fill: "none" });
        const fm = flowMask(this.skin, "s" + i, "down");
        fill.setAttribute("mask", `url(#${fm.id}m)`);
        return { el, fill, stroke, fm, st: { on: true }, i };
      });
      // rendi i vizatimit: më të thellët së pari, koka në fund (mbulon bazën e qafave)
      this.relate();
      [...this.items].sort((a, b) => b.depth - a.depth).forEach((it) => { this.gFill.append(it.fill); this.skin.gs.append(it.stroke); });
      this.gFill.append(this.headP);
    }
    // marrëdhëniet: prindi i secilit syth është koka ose sythi sipër tij me mbivendosjen më të madhe horizontale
    relate() {
      const rows = [];
      this.rects.forEach((r, i) => { let row = rows.find((x) => Math.abs(x.y - r.y) < 6); if (!row) rows.push((row = { y: r.y, idx: [] })); row.idx.push(i); });
      rows.sort((a, b) => a.y - b.y);
      this.items.forEach((it) => { it.parent = -1; it.depth = 0; it.rel = "attached"; });
      rows.forEach((row, ri) => row.idx.forEach((i) => {
        const it = this.items[i]; if (!it) return;
        it.row = ri; it.depth = ri;
        if (ri === 0) { it.parent = -1; it.rel = "attached"; return; }
        const r = this.rects[i];
        let best = -1, ov = 0;
        rows[ri - 1].idx.forEach((j) => { const q = this.rects[j]; const o = Math.min(r.x + r.w, q.x + q.w) - Math.max(r.x, q.x); if (o > ov) { ov = o; best = j; } });
        it.parent = best; it.rel = "detached";
      }));
      this.rows = rows.length;
    }
    toggle(open) {
      this.open = open;
      const flip = FLIP.first(this.el);
      if (open) {
        this.subs.hidden = false; this.measure(false); this.build();
        flip.play();
        this.run(1, 0);
      } else {
        // sythat ruajnë gjeometrinë e fundit të matur ndërsa tkurren; layout-i angazhohet kur përmbajtja është shuar
        this.run(0, 0, () => { const fl = FLIP.first(this.el); const keep = this.rects; this.subs.hidden = true; this.measure(false); this.rects = keep; this.relate(); this.draw(); fl.play(); });
      }
    }
    run(target, delay, done) {
      const go = () => {
        this.p.to(target);
        let fired = false;
        Clock.add((dt) => {
          const prev = this.p.x, rest = this.p.step(dt);
          this.speed = Math.abs(this.p.x - prev) / Math.max(dt, 1) * 1000 * 160;
          // mbyllja: layout-i angazhohet kur përmbajtja është zhdukur, që fqinjët të lëvizin bashkë me tkurrjen
          if (target === 0 && !fired && this.p.x < 0.52) { fired = true; done && done(); }
          this.draw();
          if (rest && target === 0 && !fired) { fired = true; done && done(); }
          return !rest;
        });
      };
      delay ? setTimeout(go, delay) : go();
    }
    draw() {
      const P = this.p.x, H = this.head, nRows = Math.max(1, this.rows || 1);
      this.headP.setAttribute("d", rr(H.x, H.y, H.w, H.h + (this.rects.length && P > 0.01 ? 0 : 0), H.r));
      const rects = [];
      this.items.forEach((it, i) => {
        const R0 = this.rects[i];
        if (!R0) { it.fill.setAttribute("d", ""); it.stroke.setAttribute("d", ""); return; }
        // koha e secilit syth: rreshtat e thellë nisin më vonë (mbivendosje, jo faza të ndara)
        const lag = (it.depth / nRows) * 0.42 + (i % 4) * 0.025;
        const q = clamp((P - lag) / (1 - lag * 0.9), 0, 1);
        const par = it.parent < 0 ? H : rects[it.parent] || H;
        // origjina: farë në buzën e prindit, nën qendrën e sythit (e kufizuar brenda buzës)
        const ax = clamp(R0.x + R0.w / 2, par.x + 18, par.x + par.w - 18);
        const seed = Math.max(6, Math.min(R0.h, 14));
        const g = sm(0, 0.85, q), gw = sm(0.18, 1, q);
        const w = lerp(seed, R0.w, gw), h = lerp(seed * 0.7, R0.h, g);
        const top = lerp(par.y + par.h - seed * 0.25, R0.y, g);
        const cx = lerp(ax, R0.x + R0.w / 2, sm(0.1, 0.95, q));
        const cur = { x: cx - w / 2, y: top, w, h, r: Math.min(R0.r, h / 2, w / 2) };
        rects[i] = cur;
        const gap = cur.y - (par.y + par.h);
        const hw = q <= 0.001 ? 0 : waist(it.st, gap, Math.min(cur.w, cur.h, par.w * 0.5), this.speed, it.rel, R0.h + 12);
        const d = q <= 0.001 ? { fill: "", stroke: "" } : bud("down", par, cur, hw);
        it.fill.setAttribute("d", d.fill);
        it.stroke.setAttribute("d", d.stroke);
        // konturi transparent para materialit; materiali rrjedh nga qafa; teksti shfaqet kur ka vend
        it.stroke.style.opacity = (sm(0.02, 0.25, q) * (1 - 0.55 * sm(0.75, 1, q))).toFixed(3);
        setFlow(it.fm, sm(0.3, 0.92, q));
        const c = sm(0.72, 0.97, q);
        it.el.style.opacity = c.toFixed(3);
        it.el.style.transform = c < 1 ? `translate3d(0,${((1 - c) * 5).toFixed(1)}px,0)` : "";
        it.el.style.visibility = q <= 0.001 ? "hidden" : "";
      });
      // koka: deformim pothuajse i padukshëm në fillim (fryrje e lehtë drejt sythave)
      this.skin.svg.setAttribute("viewBox", `0 0 ${f1(this.B.width)} ${f1(this.B.height)}`);
    }
  }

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

  /* ---------- Kalendari: fole konkave rreth medaljonit të datës (kontroll ekzistues) ---------- */
  function nestCard(card) {
    if (card.dataset.fxn) return;
    const med = $(".dm", card); if (!med) return;
    card.dataset.fxn = "1"; card.classList.add("fx-nest");
    const skin = makeSkin(card, "fx-nest-skin");
    const path = svgEl("path", { class: "fx-mat" }), rim = svgEl("path", { class: "fx-rim", fill: "none" });
    skin.gf.append(path); skin.gs.append(rim);
    const depth = new Spring(0, { k: 190, c: 27 });
    let G = null;
    const measure = () => {
      const B = card.getBoundingClientRect(), M = med.getBoundingClientRect();
      G = { w: B.width, h: B.height, uN: M.left - B.left + M.width / 2, rn: M.width / 2 + 5, top: M.top - B.top + M.height / 2 };
      skin.svg.setAttribute("viewBox", `0 0 ${f1(B.width)} ${f1(B.height)}`);
      draw();
    };
    const draw = () => {
      if (!G) return;
      const d = notched(0, Math.max(0, G.top), G.w, G.h - Math.max(0, G.top), 26, G.uN, G.rn * depth.x, 10);
      path.setAttribute("d", d); rim.setAttribute("d", d);
    };
    new ResizeObserver(measure).observe(card);
    measure();
    setTimeout(() => { depth.to(1); Clock.add((dt) => { const r = depth.step(dt); draw(); return !r; }); }, 160);
  }

  /* ---------- Panelet e lëngshme nga buza (të gjitha .sheet ekzistuese) ----------
     Paneli lind si menisk nga buza e poshtme; dialogët në mes lindin nga kontrolli që i hapi.
     Mbyllja: një kopje pa prekje e përmbajtjes tkurret mbrapsht në buzë (morfogjeneza e kundërt). */
  let lastTap = null;
  document.addEventListener("pointerdown", (e) => { const t = e.target.closest && e.target.closest("button, a, [role=button]"); if (t) { const r = t.getBoundingClientRect(); lastTap = { x: r.left, y: r.top, w: r.width, h: r.height, r: Math.min(r.height / 2, 22), at: Date.now() }; } }, { capture: true, passive: true });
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
    if (!st.edge) {   // dialog në mes: lind nga kontrolli i prekur (ose nga qendra)
      const o = lastTap && Date.now() - lastTap.at < 1500 ? lastTap : { x: innerWidth / 2 - 20, y: innerHeight / 2 - 20, w: 40, h: 40, r: 20 };
      st.S = rectSprings(o, { k: 240, c: 30 });
      RECT.forEach((k) => st.S[k].to(st.R[k]));
    }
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
    if (st.edge) d = meniscus(W, H, st.R.x, st.R.x + st.R.w, st.R.y, sm(0, 1, p), sm(0.05, 0.85, st.pw.x));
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
    const back = lastTap && Date.now() - lastTap.at < 3000 && !st.edge ? lastTap : null;
    if (S && back) RECT.forEach((k) => S[k].to(back[k]));
    Clock.add((dt) => {
      const done = p.step(dt);
      let sdone = true; if (S) RECT.forEach((k) => { sdone = S[k].step(dt) && sdone; });
      const W = innerWidth, H = innerHeight; skin.svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      let d;
      if (st.edge) d = meniscus(W, H, st.R.x, st.R.x + st.R.w, st.R.y, sm(0, 1, p.x), sm(0.1, 0.9, p.x));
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
    const host = a && (a.matches(XFER_SEL) ? a : a.closest(XFER_SEL));
    if (!host || FX.reduced() || FX.q < 1) return;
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
  const MATS = ".door, .qk, .kn-cta, .card, .set-sec, .news-card, .note-card, .tile, .gzc, .list-item, .site-link, .today-card, .fast-card, .hub-card";
  function reveal(root, origin) {
    if (!root || FX.reduced()) return;
    const ox = origin ? origin.x : innerWidth / 2, oy = origin ? origin.y : 0;
    const vis = [];
    const take = (el) => { const r = el.getBoundingClientRect(); if (r.bottom < -40 || r.top > innerHeight + 40 || !r.width) return; vis.push([el, r]); };
    [...root.children].forEach((el) => {
      if (el.matches(".doors, .qks")) [...el.children].forEach(take);
      else if (!el.matches("svg.fx-skin")) take(el);
    });
    const maxD = Math.hypot(innerWidth, innerHeight);
    vis.forEach(([el, r]) => {
      const d = Math.hypot(r.left + r.width / 2 - ox, r.top + r.height / 2 - oy) / maxD;
      const delay = Math.round(d * 260 * Clock.factor);
      if (el.matches(MATS)) {
        // kontur transparent → materiali rrjedh me drejtim nga origjina → përmbajtja
        const ang = Math.round(Math.atan2(r.top + r.height / 2 - oy, r.left + r.width / 2 - ox) * 180 / Math.PI) + 90;
        el.style.setProperty("--fxd", ang + "deg");
        el.classList.add("fx-pre");
        el.style.setProperty("--fx-t", (0.62 * Clock.factor).toFixed(2) + "s");
        setTimeout(() => el.classList.remove("fx-pre"), delay + 16);
      } else if (el.animate) {
        el.animate([{ opacity: 0, transform: "translate3d(0,8px,0)" }, { opacity: 1, transform: "none" }], { duration: 420 * Clock.factor, delay, easing: "cubic-bezier(.22,.8,.2,1)", fill: "backwards" });
      }
    });
  }
  FX.reveal = reveal;

  /* ---------- Kthimi: faqja tkurret mbrapsht në derën nga erdhi ---------- */
  function backXfer(fromHash) {
    if (!fromHash || FX.reduced() || FX.q < 1) return false;
    const want = fromHash.replace(/\/$/, "");
    const host = $$(`a[href="${CSS.escape(want)}"]`, $(".pane-list") || document).map((a) => (a.matches(XFER_SEL) ? a : a.closest(XFER_SEL))).find(Boolean);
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
      [$(".pane-list"), $(".pane-main")].forEach((p) => { if (!p) return; try { protectIcons(p); tintCards(p); $$(".doors", p).forEach(composeDoors); $$(".qk-wide", p).forEach(nestCard); $$(".qks", p).forEach(composeQks); } catch (e) { /* */ } });
    });
  });
  [$(".pane-list"), $(".pane-main")].forEach((p) => p && panesMO.observe(p, { childList: true, subtree: true }));
  FX.arrive = (hash, view) => {
    const pane = $(".pane-list"), main = $(".pane-main");
    [pane, main].forEach((p) => { try { protectIcons(p); tintCards(p); } catch (e) { /* */ } });
    // kompozimi para shfaqjes: maten dhe korrigjohen dyert, pastaj fillon lëvizja
    [pane, main].forEach((p) => { if (!p) return; $$(".doors", p).forEach(composeDoors); $$(".qk-wide", p).forEach(nestCard); $$(".qks", p).forEach(composeQks); });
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
    if (firstArrive) { firstArrive = false; Boot.done(); }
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

  /* ---------- Hapja: unaza e ndriçuar (e vizatuar që në frame-in e parë) shndërrohet në kapsulën e navigimit ---------- */
  const Boot = (() => {
    const el = document.getElementById("fxBoot");
    let finished = false;
    const done = () => {
      if (finished || !el) return; finished = true;
      try { sessionStorage.setItem("fs.fx.booted", "1"); } catch (e) { /* */ }
      if (FX.reduced() || el.dataset.warm) { el.remove(); return; }
      const ring = el.querySelector("path"), t = Nav && Nav.target();
      const nr = Nav && Nav.nav.getBoundingClientRect();
      const from = ring.getBoundingClientRect();
      const W = innerWidth, H = innerHeight;
      const svg = el.querySelector("svg");
      // nga unaza (rreth) → kapsulë vertikale → kapsulë horizontale te skeda aktive
      const S = rectSprings({ x: from.left, y: from.top, w: from.width, h: from.height, r: from.width / 2 }, { k: 200, c: 28 });
      const to = t && nr ? { x: nr.left + t.l, y: nr.top + t.t, w: t.r - t.l, h: t.b - t.t, r: (t.b - t.t) / 2 } : { x: W / 2 - 30, y: H - 60, w: 60, h: 34, r: 17 };
      S.w.to(from.width * 0.42); S.x.to(from.left + from.width * 0.29); S.h.to(from.height * 1.25); S.y.to(from.top - from.height * 0.12);
      const hole = new Spring(1, { k: 200, c: 28 }); hole.to(0);
      const fade = new Spring(1, { k: 140, c: 24 });
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.removeAttribute("width"); svg.removeAttribute("height");
      svg.style.cssText = "position:fixed;inset:0;width:100vw;height:100dvh";
      let phase = 0, tt = 0;
      Clock.add((dt) => {
        tt += dt;
        if (phase === 0 && tt > 260 * Clock.factor) { phase = 1; RECT.forEach((k) => S[k].to(to[k])); }
        if (phase === 1 && tt > 700 * Clock.factor) { phase = 2; fade.to(0); }
        let d = true; RECT.forEach((k) => { d = S[k].step(dt) && d; }); hole.step(dt); const f = fade.step(dt);
        const r = rectOf(S), ir = Math.max(0, hole.x) * Math.min(r.w, r.h) * 0.36;
        const outer = rr(r.x, r.y, r.w, r.h, r.r);
        const inner = ir > 0.5 ? rr(r.x + r.w / 2 - ir, r.y + r.h / 2 - ir, ir * 2, ir * 2, ir) : "";
        ring.setAttribute("d", outer + inner);
        ring.setAttribute("fill-rule", "evenodd");
        el.style.opacity = fade.x.toFixed(3);
        $(".fx-boot-veil", el) && ($(".fx-boot-veil", el).style.opacity = (fade.x * 0.9).toFixed(3));
        if (phase === 2 && f) { el.remove(); return false; }
        return true;
      });
    };
    if (el && el.dataset.warm) el.remove();
    setTimeout(done, 5000);   // siguri: hapja nuk mbetet kurrë
    return { done };
  })();

  /* ---------- Kreu: veprimet e reel-it si flluska që lindin lart nga buza e poshtme ---------- */
  // (vizatohen me CSS; ngjyra e tyre vjen nga ambient.js përmes --fx-k1/--fx-k2)

  /* ---------- Mjet zhvillimi: mënyra e ngadaltë dhe hapat ---------- */
  FX.dev = {
    slow: (n) => Clock.slow(n), pause: () => Clock.pause(), resume: () => Clock.resume(), step: (ms) => Clock.step(ms),
    guard: () => Guard.log.slice(-20),
  };
})();
