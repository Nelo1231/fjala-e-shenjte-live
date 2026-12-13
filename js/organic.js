/* Fjala e Shenjtë · Organic
   Gramatika e përbashkët e ndërveprimit, mbi orën dhe sustat e fluid.js:
   prekja (shtypja/lëshimi, një ngjeshje e vetme simetrike), përzgjedhja (kapsula që rrjedh te segmenti i ri),
   ndërrimi (çelësi që zgjatet gjatë kalimit), toast-i dhe fletët janë vetëm CSS (css/qelq.css).
   Deformohet vetëm shtresa dekorative; teksti, ikonat dhe fotot nuk shtrembërohen kurrë (vetëm shkallëzim uniform i vogël). */
(() => {
  "use strict";
  const FX = window.FX;
  if (!FX || !FX.active) return;
  const R = document.documentElement;
  const Clock = FX.clock, Spring = FX.Spring;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

  /* ---------- Prekja · shtypja · lëshimi ----------
     Një gjendje e vetme për çdo kartë e buton: klasa .fx-pressed (ngjeshja simetrike vizatohet te css/qelq.css).
     Pa shtresë SVG, pa matje të faqes dhe pa kuadro animacioni gjatë prekjes. */
  const TOUCH_SEL = "button, a[href], [role=button], [role=radio], [role=tab], label.set-row, label.fx-row, summary, .qk, .door, .tile";
  const NOTOUCH = "input[type=range], textarea, input[type=text], input[type=search], select, .fx-skin, [data-fx-nopress], .feed .reel-bg, .au-editbar";
  let cur = null, sx = 0, sy = 0;
  document.addEventListener("pointerdown", (e) => {
    if (e.button || !e.isPrimary || R.classList.contains("lite")) return;
    const t = e.target.closest && e.target.closest(TOUCH_SEL);
    if (!t || t.closest(NOTOUCH) || t.matches(NOTOUCH) || t.disabled || t.getAttribute("aria-disabled") === "true") return;
    cur = t; sx = e.clientX; sy = e.clientY;
    t.classList.add("fx-pressed");
  }, { capture: true, passive: true });
  const release = () => { if (cur) { cur.classList.remove("fx-pressed"); cur = null; } };
  document.addEventListener("pointerup", release, { capture: true, passive: true });
  document.addEventListener("pointercancel", release, { capture: true, passive: true });
  // gishti që lëviz është rrëshqitje, jo prekje: sipërfaqja lirohet menjëherë dhe rrëshqitja mbetet e paprekur
  document.addEventListener("pointermove", (e) => { if (cur && Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 10) release(); }, { capture: true, passive: true });
  addEventListener("scroll", release, { capture: true, passive: true });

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

  /* ---------- Përmirësimi i përmbajtjes që vjen: segmentet dhe kontrollet e reja ---------- */
  let enT = 0;
  const enhance = () => { enT = 0; $$(".seg:not([data-fxs])").forEach((s) => { try { enhanceSeg(s); } catch (e) { /* */ } }); };
  new MutationObserver(() => { if (!enT) enT = requestAnimationFrame(enhance); }).observe(document.body, { childList: true, subtree: true });
  enhance();

  FX.organic = { enhanceSeg };
})();
