/* Fjala e Shenjtë · Organic
   Gramatika e përbashkët e ndërveprimit, mbi orën dhe sustat e fluid.js:
   prekja (deformim lokal + dritë), shtypja/lëshimi, mbajtja e gjatë, përzgjedhja (kapsula që rrjedh te segmenti i ri),
   ndërrimi (çelësi që zgjatet gjatë kalimit), toast-i që lind nga navigimi dhe kthehet në të, kërkimi.
   Deformohet vetëm shtresa dekorative; teksti, ikonat dhe fotot nuk shtrembërohen kurrë (vetëm shkallëzim uniform i vogël). */
(() => {
  "use strict";
  const FX = window.FX;
  if (!FX || !FX.active) return;
  const R = document.documentElement;
  const Clock = FX.clock, Spring = FX.Spring;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const f1 = (n) => Math.round(n * 10) / 10;
  const NS = "http://www.w3.org/2000/svg";
  const svgEl = (tag, at) => { const e = document.createElementNS(NS, tag); if (at) for (const k in at) e.setAttribute(k, at[k]); return e; };
  const calm = () => R.classList.contains("fx-calm");

  /* ---------- Konturi i një drejtkëndëshi me qoshe, si pika (për deformime lokale) ---------- */
  function rrPoints(w, h, r, N) {
    const a = Math.min(r, w / 2, h / 2), segs = [];
    const line = (x0, y0, x1, y1) => segs.push({ len: Math.hypot(x1 - x0, y1 - y0), at: (t) => [lerp(x0, x1, t), lerp(y0, y1, t)] });
    const arc = (cx, cy, a0) => segs.push({ len: (Math.PI / 2) * a, at: (t) => { const q = a0 + t * Math.PI / 2; return [cx + Math.cos(q) * a, cy + Math.sin(q) * a]; } });
    line(a, 0, w - a, 0); arc(w - a, a, -Math.PI / 2); line(w, a, w, h - a); arc(w - a, h - a, 0);
    line(w - a, h, a, h); arc(a, h - a, Math.PI / 2); line(0, h - a, 0, a); arc(a, a, Math.PI);
    const tot = segs.reduce((s, g) => s + g.len, 0), pts = [];
    segs.forEach((g) => { const n = Math.max(1, Math.round(N * g.len / tot)); for (let i = 0; i < n; i++) pts.push(g.at(i / n)); });
    return pts;
  }
  // kurbë e mbyllur e lëmuar (Catmull-Rom → Bézier kubike): vazhdimësi e tangjentes, pa maja
  function smooth(P) {
    const n = P.length; if (n < 3) return "";
    let d = `M${f1(P[0][0])} ${f1(P[0][1])}`;
    for (let i = 0; i < n; i++) {
      const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
      d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(p2[1] - (p3[1] - p1[1]) / 6)} ${f1(p2[0])} ${f1(p2[1])}`;
    }
    return d + "Z";
  }

  /* ---------- Prekja · shtypja · lëshimi · mbajtja e gjatë ----------
     Sipërfaqja pranon gishtin: konturi dekorativ përkulet pak pranë pikës së prekjes, drita lind aty,
     kontrolli ngjeshet uniformisht (pa shtrembërim) dhe kthehet me shpejtësinë e vet. */
  const TOUCH_SEL = "button, a[href], [role=button], [role=radio], [role=tab], label.set-row, label.fx-row, summary, .qk, .door, .tile";
  const NOTOUCH = "input[type=range], textarea, input[type=text], input[type=search], select, .fx-skin, [data-fx-nopress], .feed .reel-bg, .au-editbar";
  const layer = svgEl("svg", { class: "fx-touch", "aria-hidden": "true", focusable: "false" });
  const ldefs = svgEl("defs"); layer.append(ldefs);
  document.body.append(layer);
  const touches = new Map();
  let tuid = 0;
  function clipBox(el) {
    const c = el.closest(".pane, .sheet-card, .nav, .feed-wrap");
    if (!c || c === el) return null;
    const r = c.getBoundingClientRect();
    return { l: r.left, t: r.top, r: r.right, b: r.bottom };
  }
  function pressAmt(r) {
    if (calm()) return 0;
    const big = Math.max(r.width, r.height), area = r.width * r.height, scr = innerWidth * innerHeight;
    if (area > scr * 0.45) return 0;
    return big <= 64 ? 0.07 : big <= 160 ? 0.045 : 0.022;
  }
  function startTouch(el, e) {
    let T = touches.get(el);
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    if (!T) {
      const id = "fxt" + ++tuid;
      const g = svgEl("g"), grad = svgEl("radialGradient", { id, gradientUnits: "userSpaceOnUse" });
      grad.append(svgEl("stop", { offset: "0", class: "fx-t0" }), svgEl("stop", { offset: ".55", class: "fx-t1" }), svgEl("stop", { offset: "1", class: "fx-t2" }));
      // konturi ndriçohet vetëm pranë gishtit (dritë lokale), jo i gjithë njësoj
      const rg = svgEl("radialGradient", { id: id + "r", gradientUnits: "userSpaceOnUse" });
      rg.append(svgEl("stop", { offset: "0", class: "fx-r0" }), svgEl("stop", { offset: "1", class: "fx-t2" }));
      const cp = svgEl("clipPath", { id: id + "c" }), cr = svgEl("rect");
      cp.append(cr); ldefs.append(grad, rg, cp);
      const fill = svgEl("path", { fill: `url(#${id})` }), rim = svgEl("path", { class: "fx-trim", fill: "none", stroke: `url(#${id}r)` });
      g.append(fill, rim); layer.append(g);
      T = { el, g, grad, rg, cp, cr, fill, rim, id, p: new Spring(0, { k: 900, c: 52 }), hold: 0 };
      touches.set(el, T);
    }
    const cs = getComputedStyle(el);
    T.rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 12, r.height / 2, r.width / 2);
    T.ux = clamp(e.clientX - r.left, 0, r.width); T.uy = clamp(e.clientY - r.top, 0, r.height);
    T.amt = pressAmt(r);
    T.noSkin = false;
    T.pts = rrPoints(r.width, r.height, T.rad, Math.round(clamp((r.width + r.height) / 6, 28, 64)));
    T.w = r.width; T.h = r.height; T.r0 = r; T.clip = clipBox(el);
    T.down = true; T.at = performance.now();
    T.p.k = 900; T.p.c = 52; T.p.to(1);
    el.classList.add("fx-pressed");
    clearTimeout(T.holdT);
    // mbajtja e gjatë: shtypja thellohet ngadalë, sipërfaqja përgatit veprimet që do të dalin prej saj
    T.holdT = setTimeout(() => { if (T.down) { T.p.k = 70; T.p.c = 17; T.p.to(1.45); run(); } }, 220);
    run();
  }
  function endTouch(el) {
    const T = touches.get(el); if (!T || !T.down) return;
    T.down = false; clearTimeout(T.holdT);
    // lëshimi: kthim me shpejtësinë aktuale, me pak elasticitet (pa kërcim të tepërt)
    T.p.k = 380; T.p.c = 23; T.p.to(0);
    el.classList.remove("fx-pressed");
    run();
  }
  function drawTouch(T) {
    const el = T.el;
    if (!el.isConnected) return false;
    const p = Math.max(0, T.p.x);
    const s = 1 - T.amt * Math.min(1, p) - T.amt * 0.25 * Math.max(0, p - 1);
    // drejtkëndëshi pas ngjeshjes llogaritet nga matja e prekjes (scale rreth qendrës): asnjë lexim i faqes në kuadër
    const q = T.amt && p > 0.002 ? s : 1, r0 = T.r0;
    const r = { left: r0.left + r0.width * (1 - q) / 2, top: r0.top + r0.height * (1 - q) / 2, width: r0.width * q, height: r0.height * q };
    el.style.scale = p > 0.002 && T.amt ? s.toFixed(4) : "";
    if (p < 0.002 || T.noSkin) { T.g.style.display = "none"; return true; }
    T.g.style.display = "";
    // konturi në koordinatat e ekranit (pas ngjeshjes uniforme), me gropë të butë pranë gishtit
    const sx = r.width / T.w, sy = r.height / T.h;
    const tx = T.ux * sx, ty = T.uy * sy, mn = Math.min(r.width, r.height);
    const depth = Math.min(4.5, mn * 0.09) * p * (calm() ? 0.5 : 1), sig = Math.max(16, mn * 0.5);
    const cx = r.width / 2, cy = r.height / 2;
    const pts = T.pts.map(([x, y]) => {
      x *= sx; y *= sy;
      const k = depth * Math.exp(-(((x - tx) ** 2 + (y - ty) ** 2) / (sig * sig)));
      const nx = cx - x, ny = cy - y, l = Math.hypot(nx, ny) || 1;
      return [r.left + x + (nx / l) * k, r.top + y + (ny / l) * k];
    });
    const d = smooth(pts);
    T.fill.setAttribute("d", d); T.rim.setAttribute("d", d);
    T.grad.setAttribute("cx", f1(r.left + tx)); T.grad.setAttribute("cy", f1(r.top + ty));
    T.grad.setAttribute("r", f1(Math.max(24, Math.max(r.width, r.height) * lerp(0.35, 0.95, Math.min(1, p)))));
    T.rg.setAttribute("cx", f1(r.left + tx)); T.rg.setAttribute("cy", f1(r.top + ty));
    T.rg.setAttribute("r", f1(Math.max(30, Math.min(r.width, r.height) * 0.6 + 40 * Math.min(1, p))));
    T.fill.style.opacity = Math.min(1, p).toFixed(3);
    T.rim.style.opacity = (Math.min(1, p) * 0.9).toFixed(3);
    const c = T.clip;
    if (c) { T.cr.setAttribute("x", c.l); T.cr.setAttribute("y", c.t); T.cr.setAttribute("width", Math.max(0, c.r - c.l)); T.cr.setAttribute("height", Math.max(0, c.b - c.t)); T.g.setAttribute("clip-path", `url(#${T.id}c)`); }
    else T.g.removeAttribute("clip-path");
    return true;
  }
  let running = false;
  function run() {
    if (running) return; running = true;
    layer.setAttribute("viewBox", `0 0 ${innerWidth} ${innerHeight}`);
    Clock.add((dt) => {
      let busy = false;
      touches.forEach((T, el) => {
        const rest = T.p.step(dt);
        const alive = drawTouch(T);
        if (!alive || (rest && !T.down && T.p.x <= 0.001)) { el.style.scale = ""; T.g.remove(); T.grad.remove(); T.rg.remove(); T.cp.remove(); touches.delete(el); return; }
        busy = busy || !rest || T.down;
      });
      if (!busy && ![...touches.values()].some((T) => T.down)) { running = false; return false; }
      return true;
    });
  }
  let cur = null, sx = 0, sy = 0;
  document.addEventListener("pointerdown", (e) => {
    if (e.button || !e.isPrimary || R.classList.contains("lite")) return;
    const t = e.target.closest && e.target.closest(TOUCH_SEL);
    if (!t || t.closest(NOTOUCH) || t.matches(NOTOUCH) || t.disabled || t.getAttribute("aria-disabled") === "true") return;
    // kartat me rreth-burim (simboli/medaljoni): rrethi nuk lëviz kurrë, ndaj karta nuk ngjeshet dhe nuk merr dritë drejtkëndore
    if (t.matches(".v8-bud, .fx-skin-bud, .v8-sym, [data-bud]") || t.closest(".v8-unit") || t.querySelector(".v8-sym, [data-bud]")) return;
    cur = t; sx = e.clientX; sy = e.clientY;
    startTouch(t, e);
  }, { capture: true, passive: true });
  const release = () => { if (cur) { endTouch(cur); cur = null; } };
  document.addEventListener("pointerup", release, { capture: true, passive: true });
  document.addEventListener("pointercancel", release, { capture: true, passive: true });
  // gishti që lëviz është rrëshqitje, jo prekje: sipërfaqja lirohet menjëherë dhe rrëshqitja mbetet e paprekur
  document.addEventListener("pointermove", (e) => { if (cur && Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 10) release(); }, { capture: true, passive: true });
  addEventListener("scroll", release, { capture: true, passive: true });
  addEventListener("resize", () => layer.setAttribute("viewBox", `0 0 ${innerWidth} ${innerHeight}`));

  /* ---------- Përzgjedhja: kapsula aktive rrjedh drejt segmentit të ri (.seg ekzistuese) ----------
     Buza që prin lëviz shpejt, ajo pas vjen me vonesë; gjatë shtrirjes kapsula hollohet (ruan masën),
     pastaj ulet mbi zgjedhjen e re. Kur faqja rivizatohet, kapsula vazhdon nga vendi ku ishte. */
  const segMem = new Map();
  let segTapAt = 0;
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest(".seg")) segTapAt = Date.now(); }, true);
  const segKey = (seg) => [...seg.classList].filter((c) => !/^fx-/.test(c)).sort().join(".");
  function enhanceSeg(seg) {
    if (seg.dataset.fxs) return;
    const items = () => [...seg.children].filter((x) => x.matches("button, a"));
    if (items().length < 2) return;
    seg.dataset.fxs = "1";
    const cap = document.createElement("span");
    cap.className = "fx-segcap"; cap.setAttribute("aria-hidden", "true");
    seg.prepend(cap); seg.classList.add("fx-seg");
    const L = new Spring(0, { k: 420, c: 40 }), Rr = new Spring(0, { k: 420, c: 40 }), T = new Spring(0, { k: 380, c: 38 }), B = new Spring(0, { k: 380, c: 38 });
    let ready = false, lastC = 0, tw = 1, th = 1;
    const key = segKey(seg);
    const target = () => {
      const on = items().find((x) => x.getAttribute("aria-checked") === "true" || x.getAttribute("aria-selected") === "true");
      if (!on || !on.offsetWidth) return null;
      return { l: on.offsetLeft, r: on.offsetLeft + on.offsetWidth, t: on.offsetTop, b: on.offsetTop + on.offsetHeight };
    };
    const draw = () => {
      const w = Math.max(6, Rr.x - L.x);
      // ruajtja e masës: sa më shumë zgjatet, aq më e hollë bëhet (pa kaluar 18%)
      const st = clamp(w / Math.max(1, tw) - 1, 0, 1.5), sq = Math.min(0.18, st * 0.3) * th / 2;
      cap.style.transform = `translate3d(${L.x.toFixed(2)}px,${(T.x + sq).toFixed(2)}px,0)`;
      cap.style.width = w.toFixed(2) + "px";
      cap.style.height = Math.max(6, B.x - T.x - 2 * sq).toFixed(2) + "px";
      segMem.set(key, { l: L.x, r: Rr.x, t: T.x, b: B.x });
    };
    const go = (instant) => {
      const t = target();
      if (!t) { cap.style.opacity = "0"; return; }
      cap.style.opacity = "1";
      tw = t.r - t.l; th = t.b - t.t;
      const c = (t.l + t.r) / 2;
      if (!ready || instant || FX.reduced()) {
        const m = !ready && !instant && segMem.get(key);
        ready = true;
        if (m && Date.now() - segTapAt < 2500 && Math.abs((m.l + m.r) / 2 - c) > 2) { L.set(m.l); Rr.set(m.r); T.set(m.t); B.set(m.b); lastC = (m.l + m.r) / 2; }
        else { L.set(t.l); Rr.set(t.r); T.set(t.t); B.set(t.b); lastC = c; draw(); return; }
      }
      const right = c > lastC; lastC = c;
      (right ? Rr : L).k = 560; (right ? Rr : L).c = 46; (right ? L : Rr).k = 190; (right ? L : Rr).c = 28;
      L.to(t.l); Rr.to(t.r); T.to(t.t); B.to(t.b);
      Clock.add((dt) => { const a = L.step(dt), b = Rr.step(dt), c2 = T.step(dt), d = B.step(dt); draw(); return !(a && b && c2 && d) && seg.isConnected; });
    };
    new MutationObserver(() => go(false)).observe(seg, { subtree: true, attributes: true, attributeFilter: ["aria-checked", "aria-selected"] });
    new ResizeObserver(() => go(true)).observe(seg);
    go(false);
  }

  /* ---------- Ndërrimi: dorezat e çelësave zgjaten gjatë kalimit dhe tkurren mbi anën e re ---------- */
  document.addEventListener("change", (e) => {
    const s = e.target;
    if (!s.matches || !s.matches(".set-sw, .fx-sw")) return;
    s.classList.remove("fx-go"); void s.offsetWidth; s.classList.add("fx-go");
    clearTimeout(s._fxg); s._fxg = setTimeout(() => s.classList.remove("fx-go"), 480);
  }, true);

  /* ---------- Toast-i (ruajtja, konfirmimet): lind si syth nga shiriti i navigimit, qafa hollohet e shkëputet;
     kur mbaron, rikthehet dhe shkrihet në burim ---------- */
  (() => {
    const t = $("#toast"); if (!t || !FX.bud) return;
    const svg = svgEl("svg", { class: "fx-toastskin", "aria-hidden": "true", focusable: "false" });
    const path = svgEl("path", { class: "fx-toastmat" }), rim = svgEl("path", { class: "fx-rim", fill: "none" });
    svg.append(path, rim); document.body.append(svg);
    const p = new Spring(0, { k: 250, c: 30 }), st = { on: true };
    let C = null, P = null, ax = 0, active = false, speed = 0;
    const measure = () => {
      const r = t.getBoundingClientRect();
      C = { x: r.left, y: r.top, w: r.width, h: r.height, r: r.height / 2 };
      const nav = $(".nav"), nr = nav && nav.getBoundingClientRect();
      const navOn = nr && nr.width > 0 && nr.top < innerHeight - 4 && getComputedStyle(nav).visibility !== "hidden";
      P = navOn ? { x: nr.left, y: nr.top, w: nr.width, h: nr.height, r: 0 } : { x: 0, y: innerHeight, w: innerWidth, h: 40, r: 0 };
      ax = clamp(C.x + C.w / 2, P.x + 24, P.x + P.w - 24);
      svg.setAttribute("viewBox", `0 0 ${innerWidth} ${innerHeight}`);
    };
    const draw = () => {
      const q = clamp(p.x, 0, 1);
      if (!C || q <= 0.001) { path.setAttribute("d", ""); rim.setAttribute("d", ""); t.style.opacity = ""; return; }
      const seed = Math.min(C.h, 16);
      const g = sm(0, 0.85, q), gw = sm(0.16, 1, q);
      const w = lerp(seed, C.w, gw), h = lerp(seed * 0.7, C.h, g);
      const bottom = lerp(P.y + seed * 0.3, C.y + C.h, g);
      const cx = lerp(ax, C.x + C.w / 2, sm(0.1, 0.95, q));
      const cur = { x: cx - w / 2, y: bottom - h, w, h, r: Math.min(C.r, h / 2, w / 2) };
      const gap = P.y - (cur.y + cur.h);
      const hw = FX.waist ? FX.waist(st, gap, Math.min(cur.w, cur.h, P.w * 0.5), speed, "bridged", 60) : 0;
      const d = FX.bud("up", P, cur, hw);
      path.setAttribute("d", d.fill); rim.setAttribute("d", d.stroke);
      path.style.opacity = sm(0.04, 0.4, q).toFixed(3);
      rim.style.opacity = (sm(0, 0.2, q) * (1 - 0.7 * sm(0.7, 1, q))).toFixed(3);
      t.style.opacity = sm(0.72, 0.97, q).toFixed(3);
    };
    const play = (to) => {
      p.to(to);
      if (active) return; active = true;
      Clock.add((dt) => { const prev = p.x, rest = p.step(dt); speed = Math.abs(p.x - prev) / Math.max(dt, 1) * 1000 * 120; draw(); if (rest) active = false; return !rest; });
    };
    new MutationObserver(() => {
      const on = t.classList.contains("show");
      if (on) { measure(); st.on = true; play(1); } else play(0);
    }).observe(t, { attributes: true, attributeFilter: ["class"] });
    // tekst i ri ndërsa toast-i është i hapur: gjeometria rimatet, pa rinisje
    new MutationObserver(() => { if (t.classList.contains("show")) { measure(); draw(); } }).observe(t, { childList: true, characterData: true, subtree: true });
  })();

  /* ---------- Përmirësimi i përmbajtjes që vjen: segmentet dhe kontrollet e reja ---------- */
  let enT = 0;
  const enhance = () => { enT = 0; $$(".seg:not([data-fxs])").forEach((s) => { try { enhanceSeg(s); } catch (e) { /* */ } }); };
  new MutationObserver(() => { if (!enT) enT = requestAnimationFrame(enhance); }).observe(document.body, { childList: true, subtree: true });
  enhance();

  FX.organic = { touches, enhanceSeg, rrPoints, smooth };
})();
