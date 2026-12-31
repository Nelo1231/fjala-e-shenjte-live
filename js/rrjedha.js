/* =====================================================================
   Rrjedha (prova) — lëvizja e aplikacionit Rrjedha, e sjellë në Fjala
   · Susta të vërteta (k, z; hapa ≤ 4 ms), si te Rrjedha: një lëvizje e ndërprerë vazhdon nga aty ku është,
     me shpejtësinë që kishte.
   · Pelte: vetëm shtresat dekorative (pika e ngjyrës) shtypen e fryhen; përmbajtja (tekst, ikona, foto)
     nuk deformohet kurrë: vetëm shkallëzohet njëtrajtësisht, pak.
   · Përmbajtja pas formës: faqja e re del kur pika ka mbuluar ~72% të ekranit.
   · Një dridhje e lehtë në çdo ulje.
   Sustat piqen në korniza Web Animations (60 në sekondë) vetëm me transform/opacity, ndaj lëvizja vazhdon
   në kompozitor edhe kur faqja e re ndërtohet. Fiket me ?rr=0 (mbahet mend), ndizet sërish me ?rr=1.
   ===================================================================== */
(() => {
  "use strict";
  const D = document, R = D.documentElement;
  if (!("animate" in Element.prototype)) return;
  let on = true;
  try {
    const q = /[?&]rr=([01])(?:[&#]|$)/.exec(location.search);
    if (q) localStorage.setItem("fs.rr", q[1]);
    on = localStorage.getItem("fs.rr") !== "0";
  } catch (e) { /* */ }
  if (!on) return;
  R.classList.add("rr");

  const calmQ = matchMedia("(prefers-reduced-motion: reduce)");
  const still = () => calmQ.matches;
  const lite = () => R.classList.contains("lite");
  const HZ = 60, FR = 1000 / HZ;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const r4 = (n) => Math.round(n * 1e4) / 1e4, r1 = (n) => Math.round(n * 10) / 10;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const norm = (h) => { h = String(h || "").replace(/^#?\/?/, "#/").split("?")[0]; return h === "#/kreu" ? "#/" : h.replace(/\/$/, "") || "#/"; };

  /* ---------- susta: si Spring.java te Rrjedha (c = 2·z·√k, hapa ≤ 4 ms, qetësim kur |x−t| < e dhe |v| < 12e) ---------- */
  class Spring {
    constructor(x, k, z, e) { this.x = x; this.v = 0; this.t = x; this.k = k; this.z = z; this.e = e || 5e-4; }
    step(dt) {
      const c = 2 * this.z * Math.sqrt(this.k), n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
      for (let i = 0; i < n; i++) { this.v += (-this.k * (this.x - this.t) - c * this.v) * h; this.x += this.v * h; }
      if (Math.abs(this.x - this.t) < this.e && Math.abs(this.v) < this.e * 12) { this.x = this.t; this.v = 0; return true; }
      return false;
    }
  }
  const sp = (x, t, k, z, v, e) => { const s = new Spring(x, k, z, e); s.t = t; if (v) s.v = v; return s; };
  const tune = (s, t, k, z) => { s.t = t; if (k) s.k = k; if (z) s.z = z; return s; };

  /* ---------- pjekja: sustat simulohen 60 herë në sekondë dhe bëhen korniza; historia lejon ndërprerjen pa kërcim ---------- */
  function bake(S, f, max) {
    const keys = Object.keys(S), out = [], hist = [], lim = (max || 1600) / FR;
    const put = () => { f(S).forEach((k, j) => (out[j] || (out[j] = [])).push(k)); hist.push(keys.map((k) => [S[k].x, S[k].v])); };
    put();
    for (let i = 0; i < lim; i++) {
      let rest = true;
      for (const k of keys) rest = S[k].step(1 / HZ) && rest;
      put();
      if (rest) break;
    }
    return { out, hist, keys, ms: Math.max(FR, (hist.length - 1) * FR) };
  }
  function play(els, S, f, o) {
    o = o || {};
    const b = bake(S, f, o.max), anims = [];
    els.forEach((el, j) => {
      if (!el || !b.out[j]) return;
      try { anims.push(el.animate(b.out[j], { duration: b.ms, easing: "linear", fill: o.fill || "forwards", delay: o.delay || 0 })); } catch (e) { /* */ }
    });
    const m = { S, b, anims, delay: o.delay || 0 };
    m.done = anims.length ? anims[0].finished.then(() => true, () => false) : Promise.resolve(true);
    return m;
  }
  /* Sa ka ecur lëvizja tani. Ora e dokumentit ngrin gjatë një detyre të gjatë (ndërtimi i faqes), ndaj llogaritet
     nga ora e vërtetë dhe nisja e animacionit; pa nisje të njohur (ende në pritje) = 0. */
  const ran = (m) => {
    const a = m && m.anims[0]; if (!a) return m ? m.b.ms : 0;
    if (a.playState === "finished") return m.b.ms;
    const t = a.startTime != null ? performance.now() - a.startTime : a.currentTime != null ? +a.currentTime : 0;
    return clamp(t - m.delay, 0, m.b.ms);
  };
  // gjendja e sustave në çastin ku ndodhet animacioni (ndërmjet dy kornizave)
  function seek(m) {
    const H = m.b.hist, t = ran(m);
    const p = clamp(t / FR, 0, H.length - 1), i = Math.floor(p), u = p - i, A = H[i], B = H[Math.min(H.length - 1, i + 1)];
    m.b.keys.forEach((k, j) => { m.S[k].x = A[j][0] + (B[j][0] - A[j][0]) * u; m.S[k].v = A[j][1] + (B[j][1] - A[j][1]) * u; });
    return m.S;
  }
  const cancel = (m) => { if (m) m.anims.forEach((a) => { try { a.cancel(); } catch (e) { /* */ } }); };
  // koha (ms) kur gjendja e plotëson kushtin për herë të parë
  const when = (m, ok) => { const H = m.b.hist; for (let i = 0; i < H.length; i++) if (ok(H[i])) return i * FR; return m.b.ms; };
  // një kurbë 0 → 1 e pjekur një herë (për shumë elemente me të njëjtën sustë)
  const curves = new Map();
  function curve(k, z) {
    const key = k + "|" + z; if (curves.has(key)) return curves.get(key);
    const s = sp(0, 1, k, z), P = [0];
    for (let i = 0; i < 120; i++) { const rest = s.step(1 / HZ); P.push(s.x); if (rest) break; }
    curves.set(key, P); return P;
  }

  /* ---------- dridhjet: si Haptics.java (trokitje · klik · ulje = goditje + trokitje pas 60 ms) ---------- */
  const HAP = { tick: [[7], 80], click: [[10], 140], land: [[14, 60, 7], 180] };
  let lastBuzz = 0;
  function buzz(kind) {
    const p = HAP[kind], t = performance.now();
    if (!p || still() || t - lastBuzz < 60) return;
    lastBuzz = t;
    try {
      const A = window.FSAndroid;
      if (A && A.haptic) A.haptic(JSON.stringify(p[0]), p[1]);
      else if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(p[0]);
    } catch (e) { /* */ }
  }

  /* ---------- faqet ---------- */
  const host = () => D.querySelector(".app") || D.body;
  const panes = () => [...D.querySelectorAll(".pane-list, .pane-main")];
  const shown = (p) => p && p.isConnected && p.getClientRects().length && p.clientWidth > 0;
  const visPane = () => panes().find(shown) || null;
  let drop = null, fades = [], readyP = null, tabAt = 0;

  // faqja e re zë fillin kryesor vetëm pasi lëvizja ka nisur vërtet në kompozitor (animation.ready: ~2 kuadro);
  // përndryshe pika do të rrinte e ngrirë sa ndërtohet faqja
  function frame(a) {
    if (readyP) return readyP;
    return (readyP = new Promise((res) => {
      let ok = false;
      const go = () => { if (!ok) { ok = true; readyP = null; res(); } };
      if (a && a.ready) a.ready.then(() => setTimeout(go, 0), go); else requestAnimationFrame(() => setTimeout(go, 0));
      setTimeout(go, 50);    // telefon i ngadaltë ose faqe në sfond (pa kuadro): mos e mbaj rrugën më shumë
    }));
  }
  // përmbajtja që ikën tretet shpejt (te Rrjedha: alfa e përmbajtjes me k = 1400)
  function hide(ms) {
    const ps = panes(), o = ps.map((p) => +getComputedStyle(p).opacity || 0), old = fades;
    fades = ps.map((p, i) => { try { return p.animate([{ opacity: o[i] }, { opacity: 0 }], { duration: ms, easing: "cubic-bezier(.3,0,.6,1)", fill: "forwards" }); } catch (e) { return null; } }).filter(Boolean);
    old.forEach((a) => { try { a.cancel(); } catch (e) { /* */ } });
  }
  function unhide() { const f = fades; fades = []; f.forEach((a) => { try { a.cancel(); } catch (e) { /* */ } }); }
  // faqja e re fryhet njëtrajtësisht nga pika e kartës (.955 → 1) ndërsa del nga e padukshmja
  function paneIn(P, cx, cy, s0, done, o0) {
    const pr = P.getBoundingClientRect();
    P.style.transformOrigin = `${r1(clamp(cx - pr.left, 0, pr.width))}px ${r1(clamp(cy - pr.top, 0, Math.max(0, Math.min(pr.height, innerHeight - pr.top))))}px`;
    const m = play([P], { s: sp(s0, 1, 260, .74), o: sp(o0 || 0, 1, o0 ? 1600 : 1100, 1, 0, 2e-3) }, (S) => [{ transform: `scale(${r4(S.s.x)})`, opacity: r4(clamp(S.o.x, 0, 1)) }], { fill: "none" });
    unhide();                                    // pas krijimit të lëvizjes së re: asnjë kuadër pa të
    P._rr = m;
    m.done.then(() => { if (P._rr === m) { P._rr = null; P.style.transformOrigin = ""; } if (done) done(); });
    return m;
  }

  /* ---------- RBox: drejtkëndësh i rrumbullakët i lëngshëm prej 6 copash me të njëjtën ngjyrë (dy breza dhe katër qoshe
     rrethore), i lëvizur vetëm me transform: kapsula e ishullit bëhet ekran pa e humbur rrumbullakimin ---------- */
  function rbox(F, cls) {
    const el = D.createElement("div");
    el.className = "rr-box " + (cls || ""); el.setAttribute("aria-hidden", "true");
    const P = [], d = 2 * F.r;
    const mk = (x, y, w, h, c) => { const i = D.createElement("i"); i.style.cssText = `left:${r1(x)}px;top:${r1(y)}px;width:${r1(Math.max(0, w))}px;height:${r1(Math.max(0, h))}px${c ? ";border-radius:50%" : ""}`; el.append(i); P.push(i); };
    mk(F.x + F.r, F.y, F.w - d, F.h); mk(F.x, F.y + F.r, F.w, F.h - d);
    mk(F.x, F.y, d, d, 1); mk(F.x + F.w - d, F.y, d, d, 1); mk(F.x, F.y + F.h - d, d, d, 1); mk(F.x + F.w - d, F.y + F.h - d, d, d, 1);
    host().append(el);
    return { el, F, els: [...P, el] };
  }
  // kornizat e 6 copave për drejtkëndëshin C (brenda F); alfa vetëm te kontejneri, që mbivendosjet të mos dyfishohen
  function rframes(F, C, a) {
    const R0 = F.r, D0 = 2 * R0, r = Math.max(0, Math.min(C.r, C.w / 2, C.h / 2)), d = 2 * r, k = r / R0;
    const T = (dx, dy, sx, sy) => ({ transform: `translate(${r1(dx)}px,${r1(dy)}px) scale(${r4(Math.max(0, sx))},${r4(Math.max(0, sy))})` });
    const X2 = F.x + F.w - D0, Y2 = F.y + F.h - D0, x2 = C.x + C.w - d, y2 = C.y + C.h - d;
    return [
      T(C.x + r - (F.x + R0), C.y - F.y, (C.w - d) / Math.max(1, F.w - D0), C.h / F.h),
      T(C.x - F.x, C.y + r - (F.y + R0), C.w / F.w, (C.h - d) / Math.max(1, F.h - D0)),
      T(C.x - F.x, C.y - F.y, k, k), T(x2 - X2, C.y - F.y, k, k), T(C.x - F.x, y2 - Y2, k, k), T(x2 - X2, y2 - Y2, k, k),
      { opacity: r4(clamp(a, 0, 1)) },
    ];
  }
  // nga kapsula I te drejtkëndëshi F: gjerësia (pw) dhe gjatësia (ph) janë susta më vete, si karta te Rrjedha (cw 250/.64, ch 300/.56)
  const grow = (I, F) => (S) => {
    const pw = S.pw.x, ph = S.ph.x, cw = clamp(pw, 0, 1), ch = clamp(ph, 0, 1);
    const w = Math.max(I.h, I.w + (F.w - I.w) * pw), h = Math.max(I.h * .7, I.h + (F.h - I.h) * ph);
    const cx = I.x + I.w / 2 + (F.x + F.w / 2 - I.x - I.w / 2) * cw, y = I.y + (F.y - I.y) * ch;
    return rframes(F, { x: cx - w / 2, y, w, h, r: I.r + (F.r - I.r) * Math.min(cw, ch) }, S.a.x);
  };

  /* ---------- faqja derdhet nga ishulli (si One UI 10): kapsula zgjatet poshtë si pelte dhe bëhet ekran; faqja e vjetër
     turbullohet e tretet. Kthimi e mbledh faqen sërish në ishull, që fryhet pak kur e pret. ---------- */
  const islBox = () => {
    const b = Isl.box(); if (b && b.w > 20) return { x: b.x, y: b.y, w: b.w, h: b.h, r: b.h / 2 };
    return { x: innerWidth / 2 - 52, y: (parseFloat(getComputedStyle(R).getPropertyValue("--safe-t")) || 0) + 15, w: 104, h: 38, r: 19 };
  };
  let veil = null;
  function blur(on, k) {
    if (lite() || still()) return;
    if (!veil) { veil = D.createElement("div"); veil.className = "rr-blur"; veil.setAttribute("aria-hidden", "true"); }
    if (!veil.isConnected) { if (!on) return; host().append(veil); }
    const S0 = veil._m ? seek(veil._m) : null, o = S0 ? S0.o.x : 0;
    cancel(veil._m);
    const m = (veil._m = play([veil], { o: sp(o, on ? 1 : 0, k || (on ? 500 : 700), 1, 0, 2e-3) }, (S) => [{ opacity: r4(clamp(S.o.x, 0, 1)) }]));
    if (!on) m.done.then((ok) => { if (ok && veil._m === m) { veil._m = null; veil.remove(); } });
  }
  function makeFlood(tone) {
    const b = rbox({ x: 0, y: 0, w: innerWidth, h: innerHeight, r: 28 }, "rr-flood");
    if (tone) for (const k in tone) if (tone[k]) b.el.style.setProperty(k, tone[k]);
    return Object.assign(b, { I: islBox(), m: null, phase: "", timer: 0, t72: 0, tone });
  }
  function kill(d) { if (!d) return; clearTimeout(d.timer); cancel(d.m); d.el.remove(); if (drop === d) drop = null; }
  function replay(d, S, f) { const m = play(d.els, S, f || grow(d.I, d.F)); cancel(d.m); d.m = m; return m; }

  // hapja: ishulli fryhet pak dhe derdh faqen; përmbajtja e vjetër turbullohet e tretet
  function lift(rect, tone) {
    if (still() || lite()) return false;
    kill(drop);
    const d = (drop = makeFlood(tone));
    d.m = play(d.els, { pw: sp(0, 1, 250, .64, 2.4), ph: sp(0, 1, 300, .56, -.5), a: sp(1, 1, 300, 1) }, grow(d.I, d.F));
    d.t72 = when(d.m, (h) => Math.min(h[0][0], h[1][0]) >= .6);
    d.phase = "open";
    hide(220); blur(true);
    Isl.jolt(1.1);
    buzz("click");
    d.timer = setTimeout(() => reveal(null, null), 1800);   // pa sinjal mbërritjeje: faqja nuk mbetet kurrë e fshehur
    frame(d.m.anims[0]);
    return true;
  }
  // faqja e re u vizatua: del nga ishulli (zmadhim i njëtrajtshëm) kur rrjedha ka mbuluar 60%; turbullira largohet
  function reveal(P, done) {
    const d = drop;
    if (!d) return false;
    if (d.phase !== "open") return d.phase === "wait" || d.phase === "show";
    d.phase = "wait"; clearTimeout(d.timer);
    const go = () => {
      if (drop !== d || d.phase !== "wait") return;
      d.phase = "show";
      const Q = shown(P) ? P : visPane(), I = d.I;
      if (Q) paneIn(Q, I.x + I.w / 2, I.y + I.h / 2, .955, done); else { unhide(); if (done) done(); }
      const S = seek(d.m);
      tune(S.a, 0, 900, 1); S.a.e = 2e-3; tune(S.pw, Math.max(1, S.pw.t)); tune(S.ph, Math.max(1, S.ph.t));
      const m = replay(d, S);
      m.done.then((ok) => { if (ok && d.m === m) kill(d); });
      blur(false);
      buzz("tick");
    };
    const wait = d.t72 - ran(d.m);
    if (wait <= 4) go(); else setTimeout(go, wait);
    return true;
  }
  // kthimi: faqja që ikën turbullohet; rrjedha mbulon ekranin (ose hapja në mes kthehet mbrapsht nga aty ku është)
  function back(P, rect, tone) {
    if (still() || lite()) return false;
    let d = drop;
    if (d && (d.phase === "open" || d.phase === "wait" || d.phase === "show")) {
      clearTimeout(d.timer);
      const S = seek(d.m);
      tune(S.a, 1, 700, 1); tune(S.pw, Math.max(1, S.pw.t)); tune(S.ph, Math.max(1, S.ph.t));
      replay(d, S);
    } else {
      kill(d);
      d = drop = makeFlood(tone);
      d.m = play(d.els, { pw: sp(1, 1, 300, 1), ph: sp(1, 1, 300, 1), a: sp(0, 1, 900, 1, 0, 2e-3) }, grow(d.I, d.F));
    }
    d.phase = "back";
    hide(160); blur(true, 800);
    d.timer = setTimeout(() => land(null), 1800);
    frame(d.m.anims[0]);
    return true;
  }
  // faqja e mëparshme u rikthye: rrjedha mblidhet në ishull (z = 1, pa kërcim); ishulli fryhet dhe dridhet kur e pret
  function land(P) {
    const d = drop;
    if (!d || d.phase !== "back") return false;
    d.phase = "land"; clearTimeout(d.timer);
    const Q = shown(P) ? P : visPane();
    try { Isl.sync(Q); } catch (e) { /* */ }          // ishulli merr formën e faqes: rrjedha mblidhet aty ku do të jetë
    d.I = islBox();
    if (Q) play([Q], { o: sp(0, 1, 1000, 1, 0, 2e-3) }, (S) => [{ opacity: r4(clamp(S.o.x, 0, 1)) }], { fill: "none" });
    unhide();
    const S = seek(d.m);
    tune(S.pw, 0, 420, 1); tune(S.ph, 0, 360, .84); tune(S.a, 1);
    const g = grow(d.I, d.F);
    const m = replay(d, S, (S) => { const fr = g(S); fr[6] = { opacity: r4(clamp(S.a.x, 0, 1) * smooth(0, .22, Math.max(S.pw.x, S.ph.x))) }; return fr; });
    const hit = when(m, (h) => Math.max(h[0][0], h[1][0]) < .05);
    const a0 = m.anims[0], hitNow = () => setTimeout(() => { if (!drop || drop === d) { Isl.jolt(1.5); buzz("land"); } }, Math.max(0, hit - ran(m)));
    if (a0 && a0.ready) a0.ready.then(hitNow, () => {}); else hitNow();
    m.done.then((ok) => { if (ok && d.m === m) kill(d); });
    blur(false);
    return true;
  }

  /* ---------- shiriti poshtë: ikona hidhet si pelte; faqja e skedës del butë ---------- */
  D.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest(".nav-btn[data-go]");
    if (!b || still()) return;
    if (!lite()) play([b], { s: sp(.82, 1, 380, .4) }, (S) => [{ scale: String(r4(S.s.x)) }], { fill: "none" });
    const go = b.dataset.go, t = go === "kreu" ? "#/" : "#/" + go;
    if (norm(location.hash) === norm(t) || lite() || drop) return;
    tabAt = performance.now();
  }, true);
  // drita që ndjek gishtin mbi shiritin (si «touch light» te qelqi i Rrjedhës)
  D.addEventListener("pointerdown", (e) => {
    const nav = e.target.closest && e.target.closest(".nav");
    if (!nav || e.pointerType === "mouse" && e.button) return;
    const n = nav.getBoundingClientRect(), put = (ev) => { nav.style.setProperty("--rr-tx", r1(ev.clientX - n.left) + "px"); nav.style.setProperty("--rr-ty", r1(ev.clientY - n.top) + "px"); };
    put(e); nav.classList.add("rr-touch");
    const mv = (ev) => { if (ev.pointerId === e.pointerId) put(ev); };
    const end = (ev) => { if (ev.pointerId !== e.pointerId) return; nav.classList.remove("rr-touch"); removeEventListener("pointermove", mv, true); removeEventListener("pointerup", end, true); removeEventListener("pointercancel", end, true); };
    addEventListener("pointermove", mv, true); addEventListener("pointerup", end, true); addEventListener("pointercancel", end, true);
  }, true);
  // thirret pas çdo faqeje të vizatuar: skeda e re del; asgjë nuk mbetet e fshehur
  const feedEl = () => { const a = D.querySelector(".app"); return a && a.dataset.view === "feed" ? a.querySelector(".feed-wrap") : null; };
  function after(P) {
    try { Isl.sync(P); } catch (e) { /* ishulli nuk e ndal kurrë faqen */ }
    if (drop) return;
    const sw = Swipe.take();
    const tab = tabAt && performance.now() - tabAt < 2500;
    tabAt = 0;
    const Q = shown(P) ? P : visPane() || feedEl();
    if (sw) { Swipe.enter(Q, sw); return; }
    if (tab && Q && !lite() && !still()) paneIn(Q, innerWidth / 2, innerHeight * .78, .985, null, .45); else unhide();
  }

  /* ---------- ishulli: kapsula e errët lart, si te Rrjedha. Majtas mban diskun e muzikës, djathtas Radio Ngjallja live,
     në mes titullin e faqes (ose skedat e Kreut). Kur ndërrohet faqja zgjatet ose tkurret me sustë (pw 340/.68), shtypet
     pak si pikë (ph 420), dhe teksti i ri del kur forma ka bërë 72% të rrugës. Flluska e kthimit lind nga buza e majtë
     me qafë që hollohet e këputet. Përmbajtja nuk deformohet: vetëm kapakët lëvizin dhe mesi shtrihet. ---------- */
  const wideQ = matchMedia("(min-width: 640px), (horizontal-viewport-segments: 2), (vertical-viewport-segments: 2)");
  /* ---------- kamera e telefonit: iPhone me Dynamic Island, iPhone me notch, Android me kamerë në mes ose në cep.
     Ishulli del nga vetë kamera: një qafë e zezë mbështjell ishullin e telefonit dhe radha me titullin vjen fiks poshtë.
     E gjithë faqja ndjek të njëjtën masë (--safe-t); fletët mbi ekran të plotë mbajnë masën e vërtetë (CSS). ---------- */
  const Cam = (() => {
    const ua = navigator.userAgent, ios = /iPhone/.test(ua), A = window.FSAndroid;
    const alone = () => navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
    let probe = null, droid = null, cam = null, key = "";
    const inset = () => {
      if (!probe) { probe = D.createElement("div"); probe.setAttribute("aria-hidden", "true"); probe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;width:0;height:0;padding-top:env(safe-area-inset-top,0px)"; (D.body || R).append(probe); }
      return parseFloat(getComputedStyle(probe).paddingTop) || 0;
    };
    // {top: vija e sipërme e radhës, neck: {x, y, w, h} ose null}
    function find() {
      const VW = innerWidth, up = innerHeight > VW, sat = droid ? droid.sat : inset();
      if (!up || VW >= 640) return droid && droid.sat ? { top: droid.sat + 15, neck: null } : null;   // horizontalisht / tablet: vetëm nën shiritin e gjendjes
      if (droid) {
        const h = droid.cut;
        if (h && h.w < VW * .45 && Math.abs(h.x + h.w / 2 - VW / 2) < 26) {
          const w = Math.max(44, Math.min(h.w + 14, 150)), b = Math.max(h.y + h.h + 1, sat - 4);
          return { top: b, neck: { x: h.x + h.w / 2 - w / 2, y: Math.max(0, h.y > 3 ? h.y - 4 : b - w), w, h: 0 } };
        }
        return sat ? { top: sat + 3, neck: null } : null;
      }
      if (ios && alone()) {
        // Dynamic Island: 126 × 37 pt, 48 pt mbi vijën e sigurt (59, 62 ose 68 sipas modelit)
        if (sat >= 51) return { top: sat - 11, neck: { x: VW / 2 - 64, y: sat - 48, w: 128, h: 0 } };
        if (sat >= 40) return { top: sat + 3, neck: null };
        return null;
      }
      return null;
    }
    function read() {
      cam = find();
      const k = JSON.stringify(cam); if (k === key) return false;
      key = k;
      if (cam) R.style.setProperty("--safe-t", (Math.round((cam.top - 15) * 10) / 10) + "px"); else R.style.removeProperty("--safe-t");
      if (droid) R.style.setProperty("--cam-t", droid.sat + "px"); else R.style.removeProperty("--cam-t");
      R.classList.toggle("rr-cam", !!cam); R.classList.toggle("rr-neck", !!(cam && cam.neck));
      return true;
    }
    // Android (APK me skaj më skaj): {sat, cut: {x, y, w, h}} në px të faqes; vjen edhe kur rrotullohet telefoni
    const set = (o) => {
      const n = (v) => (Number.isFinite(+v) ? Math.max(0, Math.min(4000, +v)) : 0), c = o && o.cut;
      droid = o ? { sat: Math.min(120, n(o.sat)), cut: c && +c.w > 0 ? { x: n(c.x), y: n(c.y), w: n(c.w), h: Math.min(120, n(c.h)) } : null } : null;
      if (read()) dispatchEvent(new Event("resize"));
    };
    window.FSCam = { set };
    try { read(); } catch (e) { }
    if (A && A.edge) { try { A.edge(true); } catch (e) { } }   // masat vijnë nga aplikacioni te FSCam.set
    addEventListener("resize", () => { try { read(); } catch (e) { } });
    addEventListener("orientationchange", () => setTimeout(() => { if (read()) dispatchEvent(new Event("resize")); }, 260));
    return { neck: () => (cam && cam.neck ? { ...cam.neck, b: cam.top } : null) };
  })();
  const Isl = (() => {
    const H = 38, GAP = 6, SLOT = 41;                     // SLOT: vendi i diskut (majtas) dhe i radios (djathtas)
    const root = D.createElement("div");
    root.className = "rr-isl";
    root.innerHTML = '<span class="rr-isl-cam" aria-hidden="true"></span><div class="rr-isl-bw"><i class="rr-isl-neck" aria-hidden="true"></i><button class="rr-isl-back" type="button" aria-label="Kthehu" tabindex="-1" aria-hidden="true"><svg aria-hidden="true" focusable="false"><use href="#i-back"></use></svg></button></div>'
      + '<i class="rr-isl-l" aria-hidden="true"></i><i class="rr-isl-m" aria-hidden="true"></i><i class="rr-isl-r" aria-hidden="true"></i>'
      + '<span class="rr-isl-t" aria-hidden="true"></span>'
      + '<div class="rr-isl-tabs" role="tablist" aria-label="Kreu"><i class="rr-isl-ind" aria-hidden="true"></i></div>'
      + '<button class="rr-isl-radio" type="button" aria-label="Radio Ngjallja · dëgjo live" aria-pressed="false"><svg aria-hidden="true" focusable="false"><use href="#i-radio"></use></svg><i aria-hidden="true"></i></button>';
    const $ = (s) => root.querySelector(s);
    // flluska e kthimit rri gjithmonë në cepin lart majtas: jashtë ishullit (që nuk zhduket kur ishulli zbehet gjatë lëvizjes)
    const bw = $(".rr-isl-bw"), neck = $(".rr-isl-neck"), bk = $(".rr-isl-back"), L = $(".rr-isl-l"), M = $(".rr-isl-m"), Rt = $(".rr-isl-r");
    document.body.appendChild(bw);   // jashtë ishullit: referencat u morën më lart
    const tx = $(".rr-isl-t"), tabsEl = $(".rr-isl-tabs"), ind = $(".rr-isl-ind"), radio = $(".rr-isl-radio");
    const st = { on: false, mode: "", w: 0, c: 0, title: "", back: false, m: null, mb: null, ma: null };
    let mounted = false;
    const disc = () => D.getElementById("musicDisc");
    const mount = () => { if (!mounted && D.body) { D.body.append(root); mounted = true; } };

    // gjerësia e titullit (pa e vizatuar): një matës i fshehtë me të njëjtën gërmë
    let ruler = null;
    const measure = (t) => {
      if (!ruler) { ruler = D.createElement("span"); ruler.className = "rr-isl-ruler"; ruler.setAttribute("aria-hidden", "true"); root.append(ruler); }
      ruler.textContent = t; return ruler.offsetWidth;    // gjerësia e faqosjes: pa ndikimin e shkallëzimit të ishullit
    };
    // gjeometria: majtas flluska e kthimit, djathtas butonat e faqes (nëse ka). Ishulli rri në mes (simetrik); vetëm kur
    // s'nxë, rrëshqet pak anash brenda hapësirës së lirë (në vend që ta presë titullin)
    const acts = (head) => (head ? [...head.children].filter((c) => !c.matches("h1, h2, .back-btn") && c.offsetWidth > 0) : []);
    const geom = (t, head, back) => {
      const VW = innerWidth, cx = VW / 2, left = back ? 12 + H + GAP : 12, A = acts(head);
      let right = VW - 12;
      // vendi i butonave sipas faqosjes (pa transform): faqja që po hyn me rrëshqitje nuk e zhvendos ishullin
      if (A.length) { let x = Infinity; for (const a of A) { let l = 0; for (let e = a; e; e = e.offsetParent) l += e.offsetLeft; x = Math.min(x, l); } right = Math.min(right, x - 8); }
      else if (back) right = VW - left;
      const nk = Cam.neck(), lo = Math.max(2 * SLOT + 40, nk ? nk.w + 58 : 0), W = clamp(Math.ceil(measure(t)) + 2 * SLOT + 12, lo, Math.max(lo, right - left));
      return { W, C: clamp(cx, left + W / 2, right - W / 2) };
    };
    const tabsGeom = (n) => { const VW = innerWidth; return { W: Math.min(VW - 24, 2 * SLOT + n * 80), C: VW / 2 }; };

    // ndërrimi i tekstit: i vjetri ikën shpejt (k 1400), i riu del kur forma ka bërë 72% (ca 300 te Rrjedha)
    function text(t, delay) {
      const old = tx.querySelector("b:not(.out)");
      if (old && old.textContent === t) return;
      const nb = D.createElement("b"); nb.textContent = t; tx.append(nb);
      if (old) {
        old.classList.add("out");
        const m = play([old], { o: sp(1, 0, 1400, 1, 0, 2e-3), y: sp(0, -7, 600, 1) }, (S) => [{ opacity: r4(clamp(S.o.x, 0, 1)), transform: `translateY(${r1(S.y.x)}px)` }]);
        m.done.then(() => old.remove());
      }
      if (still() || lite()) return;
      play([nb], { o: sp(0, 1, 300, 1, 0, 2e-3), y: sp(6, 0, 300, .8) }, (S) => [{ opacity: r4(clamp(S.o.x, 0, 1)), transform: `translateY(${r1(S.y.x)}px)` }], { fill: "backwards", delay: Math.max(0, delay || 0) });
    }

    // forma: kapakët lëvizin, mesi shtrihet; e gjithë kapsula shtypet pak kur ndryshon gjerësia. Disku (jashtë ishullit,
    // që videoja të mos rinisë) ndjek kapakun e majtë. Gjerësia (w) dhe qendra (c) janë susta në piksel.
    const docked = () => { const d = disc(); return d && R.classList.contains("rr-isl-dock") && !d.classList.contains("big") ? d : null; };
    // qafa e zezë nga kamera te radha; butonat e faqes mund ta shtyjnë radhën anash: pa mbështetje, qafa nuk vizatohet
    const camEl = $(".rr-isl-cam");
    function neckTo(l, w) {
      const k = Cam.neck(), a = k ? k.x - l : 0, b = k ? l + w - (k.x + k.w) : 0, on = !!k && a >= 8 && b >= 8;
      root.classList.toggle("rr-isl-hw", on);
      if (!on) return;
      const cs = camEl.style;
      cs.left = r1(a) + "px"; cs.top = r1(k.y - k.b) + "px"; cs.width = r1(k.w) + "px"; cs.height = r1(k.b - k.y + 20) + "px";
      cs.setProperty("--cr", r1(Math.min(k.w / 2, (k.b - k.y) / 2 + 1)) + "px");
      cs.setProperty("--fl", a >= 30 ? "12px" : "0px"); cs.setProperty("--fr", b >= 30 ? "12px" : "0px");
    }
    function place(W2, C2) {
      root.style.width = W2 + "px"; root.style.left = r1(C2 - W2 / 2) + "px"; st.w = W2; st.c = C2;
      const d = disc(); if (d) d.style.setProperty("--rr-isl-l", r1(C2 - W2 / 2) + "px");
      neckTo(C2 - W2 / 2, W2);
      if (st.mode === "tabs") layTabs();
    }
    function morph(W2, C2, jump) {
      const S0 = st.m ? seek(st.m) : null;
      const w0 = S0 ? S0.w.x : st.w || W2, v0 = S0 ? S0.w.v : 0, c0 = S0 ? S0.c.x : st.c || C2, cv = S0 ? S0.c.v : 0, y0 = S0 ? S0.y.x : 1, yv = S0 ? S0.y.v : 0;
      cancel(st.m); st.m = null;
      place(W2, C2);
      if (jump || still() || lite() || Math.abs(W2 - w0) < .5 && Math.abs(C2 - c0) < .5 && Math.abs(v0) < 1) return 0;
      const kick = clamp(Math.abs(W2 - w0) / 140, 0, 1) * (W2 > w0 ? -1.3 : 1);
      const S = { w: sp(w0, W2, 340, .68, v0, .05), c: sp(c0, C2, 340, .68, cv, .05), y: sp(y0, 1, 420, .5, yv + kick, 2e-4) };
      const dk = docked();
      const f = (S) => {
        const w = Math.max(H, S.w.x), c = S.c.x, sy = r4(clamp(S.y.x, .8, 1.2));
        const dl = r1(c - w / 2 - (C2 - W2 / 2)), dr = r1(c + w / 2 - (C2 + W2 / 2)), dc = r1(c - C2);
        const fr = [{ transform: `translateX(${dl}px) scaleY(${sy})` }, { transform: `translateX(${dl}px) scaleY(${sy})`, width: `${r1(w)}px` },   // trupi: një copë e vetme qelqi, pa bashkime
          { transform: `translateX(${dr}px) scaleY(${sy})` }, { transform: `translateX(${dl}px)` }, { transform: `translateX(${dc}px)` }, { transform: `translateX(${dc}px)` },
          { transform: `translateX(${dr}px)` }];
        if (dk) fr.push({ translate: `${dl}px 0px` });
        return fr;
      };
      st.m = play([L, M, Rt, bw, tx, tabsEl, radio, dk], S, f, { fill: "none" });
      const d0 = Math.max(Math.abs(W2 - w0), Math.abs(C2 - c0) * 2, 1);
      return when(st.m, (h) => Math.max(Math.abs(h[0][0] - w0), Math.abs(h[1][0] - c0) * 2) >= d0 * .72);
    }
    // butonat e faqes mund të vijnë pak më vonë: gjeometria rimatet dy herë dhe forma ndjek pa kërcim
    const headNow = () => { const Q = visPane(); return Q && Q.querySelector(".page-head"); };
    // koka e faqes mund të vizatohet pak më vonë (të dhënat vijnë pas): titulli, kthimi dhe gjerësia rilexohen
    function recheck() { const a = D.querySelector(".app"); if (st.mode === "tabs" && a && a.dataset.view === "feed") return; sync(null, true); }
    // koka mund të ndryshojë edhe më vonë, ose faqja rivizatohet pa kaluar nga «arrive» (p.sh. nënfaqet e Kishave):
    // çdo ndryshim te koka e faqes rilexon ishullin, një herë në 60 ms
    let hq = 0;
    const inHead = (n) => { const e = n && (n.nodeType === 1 ? n : n.parentElement); return !!(e && e.closest && e.closest(".page-head")); };
    const hasHead = (n) => n.nodeType === 1 && (n.matches(".page-head") || !!n.querySelector(".page-head"));
    const headObs = new MutationObserver((recs) => {
      if (hq || !st.on && !mounted) return;
      for (const r of recs) {
        let hit = inHead(r.target);
        if (!hit) for (const n of r.addedNodes) if (hasHead(n)) { hit = true; break; }
        if (!hit) for (const n of r.removedNodes) if (hasHead(n)) { hit = true; break; }
        if (hit) { hq = setTimeout(() => { hq = 0; recheck(); }, 60); return; }
      }
    });
    const watchHeads = () => panes().forEach((p) => { if (!p.__rrH) { p.__rrH = 1; headObs.observe(p, { childList: true, subtree: true, characterData: true }); } });

    // flluska e kthimit: lind nga kapaku i majtë (qafa hollohet e këputet) ose kthehet e shkrihet në të
    function backTo(on) {
      if (st.back === on) return;
      st.back = on;
      bk.tabIndex = on ? 0 : -1; bk.setAttribute("aria-hidden", on ? "false" : "true");
      root.classList.toggle("rr-isl-hasback", on); document.documentElement.classList.toggle("rr-hasback", on);
      const S0 = st.mb ? seek(st.mb) : null;
      cancel(st.mb); st.mb = null;
      if (still() || lite()) return;
      const D0 = H + GAP;                                   // largësia nga kapaku: 0 = brenda tij
      const S = on ? { x: sp(S0 ? S0.x.x : D0, 0, 250, .56, S0 ? S0.x.v : 0, .05), s: sp(S0 ? S0.s.x : .5, 1, 300, .6, S0 ? S0.s.v : 0) }
        : { x: sp(S0 ? S0.x.x : 0, D0, 420, 1, S0 ? S0.x.v : 0, .05), s: sp(S0 ? S0.s.x : 1, .45, 420, 1, S0 ? S0.s.v : 0) };
      st.mb = play([bk, neck], S, (S) => {
        const x = S.x.x, q = clamp(x / D0, 0, 1);
        const nx = r4(Math.max(.001, 1 - q)), ny = r4(.92 * Math.pow(smooth(.1, 1, q), .7) + .08), na = r4(smooth(.1, .24, q) * (q < .995 ? 1 : 0));
        return [{ transform: `translateX(${r1(x)}px) scale(${r4(clamp(S.s.x, 0, 1.3))})`, opacity: on ? 1 : r4(smooth(.15, .7, 1 - q)) },
          { transform: `scale(${nx},${ny})`, opacity: na }];
      }, { fill: "none" });                                 // gjendja e qetë vjen nga CSS (.rr-isl-hasback): asgjë s'mbetet e ngrirë
      if (on) setTimeout(() => buzz("tick"), 60);
    }

    // shfaqja / fshehja e gjithë ishullit (si pika e Rrjedhës: shtypur, pastaj fryhet); disku vjen bashkë me të
    const dock = () => {
      const want = st.on && !!disc();
      if (R.classList.contains("rr-isl-dock") !== want) R.classList.toggle("rr-isl-dock", want);
      const kr = st.on && st.mode === "tabs";
      if (R.classList.contains("rr-isl-kr") !== kr) R.classList.toggle("rr-isl-kr", kr);
    };
    function show(on) {
      if (st.on === on) return;
      st.on = on;
      R.classList.toggle("rr-isl-on", on);
      root.classList.toggle("on", on);
      dock();
      const S0 = st.ma ? seek(st.ma) : null;
      cancel(st.ma); st.ma = null;
      if (still() || lite()) return;
      const S = on ? { sx: sp(S0 ? S0.sx.x : .3, 1, 300, .66, S0 ? S0.sx.v : .9), sy: sp(S0 ? S0.sy.x : .5, 1, 230, .52, S0 ? S0.sy.v : -.08), a: sp(S0 ? S0.a.x : 0, 1, 900, 1, 0, 2e-3) }
        : { sx: sp(S0 ? S0.sx.x : 1, .3, 420, 1), sy: sp(S0 ? S0.sy.x : 1, .5, 420, 1), a: sp(S0 ? S0.a.x : 1, 0, 1400, 1, 0, 2e-3) };
      const dk = on ? docked() : null;
      st.ma = play([root, dk], S, (S) => {
        const a = r4(clamp(S.a.x, 0, 1));
        return [{ transform: `scale(${r4(Math.max(.01, S.sx.x))},${r4(Math.max(.01, S.sy.x))})`, opacity: a }, { opacity: a, scale: String(r4(clamp(Math.min(S.sx.x, S.sy.x), .4, 1.1))) }];
      }, { fill: "none" });
    }
    function mode(m) {
      if (st.mode === m) return;
      st.mode = m; root.classList.toggle("tabs", m === "tabs"); dock(); dimSync();
    }

    /* Kreu: skedat e furnizimit (Thëniet · Lajmet · Video · Reels) brenda ishullit. Butonat e ishullit thërrasin butonat
       e vërtetë të faqes (që mbeten, të padukshëm, për rrëshqitjen dhe logjikën e tyre); kapsula e artë ndjek gishtin. */
    let seg = null, real = [], prox = [], segObs = null, wrapEl = null, wrapObs = null, tw = 0, indP = -1, indX = null, indM = null;
    function bindSeg(s) {
      const R2 = s ? [...s.querySelectorAll("button")].filter((b) => b.getAttribute("role") === "tab") : [];
      if (s === seg && R2.length === real.length && R2.every((b, i) => b === real[i])) return;
      seg = s; real = R2;
      prox.forEach((p) => p.remove());
      prox = real.map((b, i) => {
        const p = D.createElement("button");
        p.type = "button"; p.className = "rr-isl-tab"; p.setAttribute("role", "tab"); p.textContent = b.textContent.replace(/\s+/g, " ").trim();
        p.addEventListener("click", () => {
          const r = real[i]; if (!r || !r.isConnected) return;
          if (!lite() && !still()) play([p], { s: sp(.86, 1, 380, .4) }, (S) => [{ scale: String(r4(S.s.x)) }], { fill: "none" });
          buzz("tick"); r.click();
        });
        tabsEl.append(p); return p;
      });
      if (segObs) segObs.disconnect();
      if (s) { segObs = new MutationObserver(() => selSync(false)); segObs.observe(s, { subtree: true, attributes: true, attributeFilter: ["aria-selected", "style", "class", "aria-description"] }); }
      layTabs(); selSync(true);
    }
    const ix = (p) => SLOT + p * tw + 2;
    function layTabs() {
      const n = prox.length; if (!n || !st.w) return;
      tw = (st.w - 2 * SLOT) / n;
      ind.style.width = r1(Math.max(0, tw - 4)) + "px";
      if (indP >= 0) { cancel(indM); indM = null; indX = ix(indP); ind.style.transform = `translateX(${r1(indX)}px)`; }
    }
    function indTo(p, direct) {
      if (!(p >= 0) || !tw) return;
      const x1 = ix(p);
      if (direct || indX == null || still() || lite()) {
        cancel(indM); indM = null; indP = p; indX = x1; ind.style.transform = `translateX(${r1(x1)}px)`; return;
      }
      if (p === indP) return;
      const S0 = indM ? seek(indM) : null, x0 = S0 ? S0.x.x : indX, v0 = S0 ? S0.x.v : 0;
      cancel(indM); indM = null;
      indP = p; indX = x1; ind.style.transform = `translateX(${r1(x1)}px)`;
      if (Math.abs(x1 - x0) < .5 && Math.abs(v0) < 5) return;
      // kapsula shtrihet sipas shpejtësisë (pikë e lëngshme) dhe ndalet me pak lëkundje
      indM = play([ind], { x: sp(x0, x1, 380, .62, v0, .05) }, (S) => [{ transform: `translateX(${r1(S.x.x)}px) scaleX(${r4(clamp(1 + Math.abs(S.x.v) / 2600, 1, 1.32))})` }], { fill: "none" });
    }
    function selSync(first) {
      if (!real.length) return;
      const k = real.findIndex((b) => b.getAttribute("aria-selected") === "true");
      prox.forEach((p, i) => {
        const on = String(i === k);
        if (p.getAttribute("aria-selected") !== on) p.setAttribute("aria-selected", on);
        p.tabIndex = i === k ? 0 : -1;
        // Shenja mbetet pronë e skedës së Kreut; ishulli vetëm e pasqyron.
        const fresh = real[i].classList.contains("kr-has-radio-new");
        p.classList.toggle("kr-has-radio-new", fresh);
        const description = fresh ? real[i].getAttribute("aria-description") : null;
        if (description) p.setAttribute("aria-description", description);
        else p.removeAttribute("aria-description");
      });
      const ki = seg && seg.querySelector(".kr-ind"), m = ki && /translate3d\(\s*([-\d.]+)%/.exec(ki.style.transform || "");
      const drag = !!(m && ki.style.transition === "none");     // gishti po e tërheq furnizimin: kapsula e ndjek drejtpërdrejt
      indTo(m ? clamp(+m[1] / 100, 0, real.length - 1) : Math.max(0, k), first || drag);
    }
    // I njëjti rregull për katër skedat: fshihet gjatë lëvizjes, pamjes së pastër ose ekranit të plotë.
    function dimSync() {
      const w = wrapEl;
      const want = st.mode === "tabs" && !!w && w.isConnected && (w.classList.contains("moving")
        || R.classList.contains("vfs") || D.fullscreenElement || D.webkitFullscreenElement
        || (R.classList.contains("kr-clean") && w.classList.contains("kr-news")));
      if (root.classList.contains("dim") !== !!want) root.classList.toggle("dim", !!want);
      if (R.classList.contains("rr-isl-dim") !== !!want) R.classList.toggle("rr-isl-dim", !!want);
    }
    function watchWrap(w) {
      if (w === wrapEl) return;
      if (wrapObs) wrapObs.disconnect();
      wrapEl = w; wrapObs = new MutationObserver(dimSync); wrapObs.observe(w, { attributes: true, attributeFilter: ["class"] });
    }
    new MutationObserver(dimSync).observe(R, { attributes: true, attributeFilter: ["class"] });
    D.addEventListener("fullscreenchange", dimSync);
    D.addEventListener("webkitfullscreenchange", dimSync);

    // faqet pa kokë (p.sh. Profili): ishulli mban emrin e skedës; çdo faqe që s'është rrënja e një skede ka kthim.
    // Kreu (me të gjitha skedat e veta: Thëniet · Lajmet · Video · Reels) s'ka kurrë kthim: aty lëvizet me rrëshqitje
    const rootOf = (b) => (b.dataset.go === "kreu" ? "#/" : "#/" + b.dataset.go);
    const atRoot = () => {
      const h = norm(location.hash || "#/");
      return h === "#/" || h.startsWith("#/kreu/") || [...D.querySelectorAll(".nav-btn[data-go]")].some((b) => norm(rootOf(b)) === h);
    };
    const tabName = () => { const nb = D.querySelector('.nav-btn[aria-current="page"]'), go = nb && nb.dataset.go; return go && go !== "kreu" ? nb.textContent.replace(/\s+/g, " ").trim() : ""; };
    // faqja e re: titulli ose skedat, flluska e kthimit, gjerësia
    function sync(P, again) {
      mount(); watchHeads();
      const app = D.querySelector(".app");
      if (!app || wideQ.matches || app.classList.contains("flex-mode")) { show(false); mode(""); return; }
      if (!again) { clearTimeout(st.r1); clearTimeout(st.r2); clearTimeout(st.r3); }
      if (app.dataset.view === "feed") {
        const w = app.querySelector(".feed-wrap"), s = w && w.querySelector(".kr-seg");
        if (!s) { show(false); mode(""); return; }
        const was = st.on;
        mode("tabs"); watchWrap(w); bindSeg(s); st.title = "";
        const g = tabsGeom(prox.length || 4);
        show(true);
        morph(g.W, g.C, !was);
        layTabs(); selSync(true); backTo(false); dimSync();
        return;
      }
      const Q = shown(P) ? P : visPane();
      const head = Q ? Q.querySelector(".page-head") : null, hx = head && head.querySelector("h1, h2");
      const own = (n) => { const c = n.cloneNode(true); c.querySelectorAll("small, svg, button").forEach((x) => x.remove()); return c.textContent.replace(/\s+/g, " ").trim(); };
      const t = hx ? own(hx) : head ? "" : tabName();
      if (!t) { show(false); mode(""); return; }
      const back = head ? !!head.querySelector(".back-btn") : !atRoot(), g = geom(t, head, back), was = st.on;
      mode("title"); st.title = t;
      show(true);
      const at = was ? morph(g.W, g.C) : (morph(g.W, g.C, true), st.ma ? when(st.ma, (h) => h[0][0] >= .72) : 0);
      text(t, at);
      // titulli i gjatë zvogëlohet pak para se të pritet
      tx.style.setProperty("--isl-k", String(r4(clamp((g.W - 2 * SLOT - 12) / Math.max(1, measure(t)), .8, 1))));
      backTo(back); dimSync();
      if (!again) { st.r1 = setTimeout(recheck, 320); st.r2 = setTimeout(recheck, 900); st.r3 = setTimeout(recheck, 1800); }
    }

    // flluska e kthimit = butoni «Kthehu» i faqes (e njëjta rrugë, e njëjta histori)
    bk.addEventListener("click", () => {
      const Q = visPane(), b = Q && Q.querySelector(".page-head .back-btn");
      if (!lite() && !still()) play([bk], { s: sp(.82, 1, 380, .4) }, (S) => [{ scale: String(r4(S.s.x)) }], { fill: "none" });
      if (b) { b.click(); return; }
      // pa butonin e faqes: kthim në histori; nëse s'ka ku (lidhje e hapur drejt), te rrënja e skedës
      const nb = D.querySelector('.nav-btn[aria-current="page"][data-go]');
      if (history.length > 1) history.back(); else location.hash = nb ? rootOf(nb) : "#/";
    });
    // Radio Ngjallja live: prekja e ndez / e ndal; kur luan, unaza e kuqe dhe pika «në eter»
    const rSync = () => {
      const d = disc(), on = !!(d && d.classList.contains("radio"));
      if (radio.classList.contains("live") === on) return;
      radio.classList.toggle("live", on); radio.setAttribute("aria-pressed", String(on));
      radio.setAttribute("aria-label", on ? "Ndal Radio Ngjallja" : "Radio Ngjallja · dëgjo live");
    };
    radio.addEventListener("click", () => {
      if (!lite() && !still()) play([radio], { s: sp(.8, 1, 380, .4) }, (S) => [{ scale: String(r4(S.s.x)) }], { fill: "none" });
      buzz("click");
      const Rd = window.Radio;
      if (Rd && Rd.toggle) Rd.toggle(); else { const b = D.getElementById("radioBtn") || D.getElementById("radioPill"); if (b) b.click(); }
    });
    const watch = () => {
      const d = disc();
      if (d) new MutationObserver(rSync).observe(d, { attributes: true, attributeFilter: ["class"] });
      rSync(); dock();
    };
    if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", watch); else watch();
    addEventListener("resize", () => {
      if (!st.on) return;
      if (st.mode === "tabs") { const g = tabsGeom(prox.length || 4); morph(g.W, g.C, true); }
      else if (st.title) { const g = geom(st.title, headNow(), st.back); morph(g.W, g.C, true); }
    });
    wideQ.addEventListener && wideQ.addEventListener("change", () => sync(null));
    // fryrje e lehtë (kur derdh ose pret faqen)
    const jolt = (v) => { if (st.on && !still() && !lite()) play([root], { s: sp(1, 1, 420, .38, v || 1) }, (S) => [{ scale: String(r4(clamp(S.s.x, .9, 1.15))) }], { fill: "none" }); };
    const box = () => (st.on ? { x: root.offsetLeft, y: root.offsetTop, w: root.offsetWidth, h: root.offsetHeight } : null);
    return { sync, root, jolt, box, rect: () => (st.on && !root.classList.contains("dim") ? root.getBoundingClientRect() : null) };
  })();

  /* ---------- rrëshqitja majtas / djathtas mes skedave kryesore: Lexo · Shpirti · Kreu · Kisha · Profili. Te Kreu
     vazhdon rrëshqitja e tij (Thëniet ↔ Lajmet ↔ Video ↔ Reels); përtej skajeve kalon te skeda fqinjë. Faqja ndjek
     gishtin, flluska me ikonën e skedës së re del nga ana; në lëshim faqja hidhet me shpejtësinë e gishtit. ---------- */
  const Swipe = (() => {
    const tabs = () => [...D.querySelectorAll(".nav-btn[data-go]")];
    const rootOf = (go) => (go === "kreu" ? "#/" : "#/" + go);
    const here = () => { const h = norm(location.hash || "#/"); return tabs().findIndex((b) => norm(rootOf(b.dataset.go)) === h); };
    const krIdx = (w) => [...w.querySelectorAll(".kr-seg [role=tab]")].findIndex((b) => b.getAttribute("aria-selected") === "true");
    const SKIP = "input, textarea, select, [contenteditable], iframe, canvas, video, audio, [role=slider], .ax-sheet, .sheet, .no-swipe, .rr-isl, .nav, .disc, .kr-subs, .nr-seek, .harta, .leaflet-container";
    const covered = () => !!D.querySelector(".ax-sheet, .sheet.open, .vp-sheet.open, .gzfs, dialog[open]");
    const scrollsX = (el, stop) => {
      for (let e = el; e && e !== stop && e !== D.body; e = e.parentElement) {
        if (e.scrollWidth > e.clientWidth + 2) { const ox = getComputedStyle(e).overflowX; if (ox === "auto" || ox === "scroll") return true; }
      }
      return false;
    };
    let g = null, lab = null, pend = null;
    const look = (x) => 1 - .05 * Math.min(1, Math.abs(x) / innerWidth * 2);
    const clean = (el) => { if (el) { el.style.transform = ""; el.style.transformOrigin = ""; el.style.borderRadius = ""; } };

    function bubble(p, x, j) {
      if (!lab) { lab = D.createElement("div"); lab.className = "rr-swp"; lab.setAttribute("aria-hidden", "true"); lab.innerHTML = '<svg aria-hidden="true" focusable="false"><use href=""></use></svg><b></b>'; D.body.append(lab); }
      const b = tabs()[j];
      if (lab._j !== j) {
        lab._j = j;
        const u = b && b.querySelector("svg use"); lab.querySelector("use").setAttribute("href", u ? u.getAttribute("href") || u.getAttribute("xlink:href") || "" : "");
        lab.querySelector("b").textContent = b ? b.textContent.replace(/\s+/g, " ").trim() : "";
      }
      const W = innerWidth, gap = Math.abs(x), cx = g.dir > 0 ? W - Math.max(40, gap / 2) : Math.max(40, gap / 2);
      lab.style.transform = `translate(${r1(cx)}px,0) scale(${r4(.45 + .55 * p)})`;
      lab.style.opacity = String(r4(smooth(.05, .6, p)));
      const ready = p >= 1;
      if (lab.classList.contains("go") !== ready) { lab.classList.toggle("go", ready); if (ready) buzz("tick"); }
    }
    function bubbleOut(go) {
      if (!lab) return;
      const o = +lab.style.opacity || 0;
      lab.classList.remove("go");
      if (go && !still()) play([lab], { s: sp(1, 1.5, 300, 1), o: sp(o, 0, 600, 1, 0, 2e-3) }, (S) => [{ scale: String(r4(S.s.x)), opacity: r4(clamp(S.o.x, 0, 1)) }], { fill: "none" });
      lab.style.opacity = "0";
    }

    addEventListener("touchstart", (e) => {
      g = null;
      if (e.touches.length !== 1 || still() || wideQ.matches || drop || pend) return;
      const t = e.target, x = e.touches[0].clientX, y = e.touches[0].clientY;
      if (!t || !t.closest || t.closest(SKIP) || covered()) return;
      if (x < 18 || x > innerWidth - 18) return;          // skajet i mbeten gjestit «Prapa» të telefonit
      const i = here(); if (i < 0) return;
      const feed = feedEl(), el = feed || visPane();
      if (!el || (!feed && scrollsX(t, el))) return;
      g = { x0: x, y0: y, i, feed: !!feed, el, drag: false, x: 0, pts: [] };
    }, { passive: true, capture: true });

    addEventListener("touchmove", (e) => {
      if (!g || e.touches.length !== 1) return;
      const x = e.touches[0].clientX, y = e.touches[0].clientY, dx = x - g.x0, dy = y - g.y0;
      if (!g.drag) {
        if (Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx)) { g = null; return; }
        if (!(Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.6)) return;
        g.dir = dx < 0 ? 1 : -1;
        if (g.feed) {                                       // brenda Kreut rrëshqet furnizimi i vet, vetëm skajet janë tonat
          const k = krIdx(g.el), last = g.el.querySelectorAll(".kr-seg [role=tab]").length - 1; if (!(k >= 0 && ((g.dir < 0 && k === 0) || (g.dir > 0 && k === last)))) { g = null; return; }
        }
        g.drag = true; g.j = g.i + g.dir; g.ok = g.j >= 0 && g.j < tabs().length;
        g.el.style.transformOrigin = `50% ${r1(Math.min(innerHeight, g.el.clientHeight || innerHeight) * .45)}px`;
        g.el.style.borderRadius = "26px";
      }
      if (g.feed) e.stopPropagation();
      const W = innerWidth, xx = g.ok ? dx : dx * .22;       // pa skedë fqinjë: gome
      g.x = xx;
      g.pts.push([e.timeStamp, xx]); if (g.pts.length > 6) g.pts.shift();
      g.el.style.transform = `translateX(${r1(xx)}px) scale(${r4(look(xx))})`;
      if (g.ok) bubble(clamp(Math.abs(xx) / (W * .28), 0, 1), xx, g.j);
    }, { passive: true, capture: true });

    const end = (e) => {
      if (!g) return;
      const G = g; g = null;
      if (!G.drag) return;
      if (G.feed) e.stopPropagation();
      const W = innerWidth, el = G.el, x0 = G.x, s0 = look(x0);
      const b = G.pts[G.pts.length - 1], a = G.pts.find((p) => b && b[0] - p[0] <= 90) || b, dt = b && a ? b[0] - a[0] : 0, v = dt > 4 ? (b[1] - a[1]) / dt : 0;   // px/ms
      const go = e.type === "touchend" && G.ok && (Math.abs(x0) > W * .28 || (Math.abs(v) > .45 && Math.abs(x0) > 36 && Math.sign(v) === -G.dir));
      el.style.transform = "";
      if (!go) {
        bubbleOut(false);
        if (still() || lite()) { clean(el); return; }
        play([el], { x: sp(x0, 0, 420, .72, v * 1000, .1), s: sp(s0, 1, 420, 1) }, (S) => [{ transform: `translateX(${r1(S.x.x)}px) scale(${r4(S.s.x)})` }], { fill: "none" }).done.then(() => { if (!g || g.el !== el) clean(el); });
        return;
      }
      const m = play([el], { x: sp(x0, -G.dir * W * 1.05, 260, 1, v * 1000, 1), s: sp(s0, .9, 260, 1), o: sp(1, 0, 900, 1, 0, 2e-3) },
        (S) => [{ transform: `translateX(${r1(S.x.x)}px) scale(${r4(S.s.x)})`, opacity: r4(clamp(S.o.x, 0, 1)) }]);
      const p = (pend = { dir: G.dir, el, m, at: performance.now() });
      bubbleOut(true); buzz("click");
      const btn = tabs()[G.j];
      setTimeout(() => { if (pend === p && btn) btn.click(); }, 70);
      p.timer = setTimeout(() => { if (pend === p) { pend = null; cancel(m); clean(el); } }, 2200);   // faqja s'erdhi: asgjë nuk mbetet jashtë
    };
    addEventListener("touchend", end, { passive: true, capture: true });
    addEventListener("touchcancel", end, { passive: true, capture: true });

    // faqja e re hyn nga ana e kundërt me sustë; e vjetra lëshohet në të njëjtin kuadër
    function take() { const p = pend; if (!p || performance.now() - p.at > 2200) return null; pend = null; clearTimeout(p.timer); return p; }
    function enter(Q, p) {
      if (!Q || still() || lite()) { cancel(p.m); clean(p.el); unhide(); return; }
      if (Q !== p.el) clean(Q);
      Q.style.transformOrigin = `50% ${r1(Math.min(innerHeight, Q.clientHeight || innerHeight) * .45)}px`;
      play([Q], { x: sp(p.dir * innerWidth * .3, 0, 300, .86, 0, .1), s: sp(.94, 1, 300, .86), o: sp(0, 1, 900, 1, 0, 2e-3) },
        (S) => [{ transform: `translateX(${r1(S.x.x)}px) scale(${r4(S.s.x)})`, opacity: r4(clamp(S.o.x, 0, 1)) }], { fill: "none" }).done.then(() => { if (!pend) { Q.style.transformOrigin = ""; Q.style.borderRadius = ""; } });
      cancel(p.m); if (p.el !== Q) clean(p.el); else Q.style.borderRadius = "";
      unhide();
    }
    return { take, enter };
  })();

  /* ---------- shtresat e nënkategorive ---------- */
  // shtresa rritet nga karta me një sustë që kalon pak përtej (njëtrajtësisht); dridhje e lehtë kur mbushet
  function pour(me) {
    if (still() || lite()) return null;
    const el = me.el, c = me.cr;
    const I = Isl.box(), er = I ? el.getBoundingClientRect() : null;   // shtresa del nga ishulli (si çdo përmbajtje)
    el.style.transformOrigin = I ? `${r1(I.x + I.w / 2 - er.left)}px ${r1(I.y + I.h / 2 - er.top)}px` : c ? `${r1(c.left + c.width / 2 - 12)}px ${r1(c.top + c.height / 2 - (me.top || 0))}px` : "50% 30%";
    const m = play([el], { s: sp(.82, 1, 300, .6), o: sp(0, 1, 600, 1, 0, 2e-3) }, (S) => [{ transform: `scale(${r4(S.s.x)})`, opacity: r4(clamp(S.o.x, 0, 1)) }], { fill: "none" });
    setTimeout(() => { if (!me.dead) buzz("tick"); }, 90);
    return m.anims[0] || null;
  }
  // nënkategoritë derdhen nga karta si pika, njëra pas tjetrës, me pak lëkundje
  function subs(me, list, rs, sx, sy, keep) {
    if (still() || lite()) return false;
    const P = curve(250, .56), ms = (P.length - 1) * FR, I = Isl.box();
    if (I) { sx = I.x + I.w / 2; sy = I.y + I.h / 2; }   // nënkategoritë derdhen nga ishulli
    list.forEach((x, i) => {
      const r = rs[i]; if (!r || r.top > innerHeight) return;
      const dx = (sx - r.left - r.width / 2) * .85, dy = (sy - r.top - r.height / 2) * .85;
      const kf = P.map((p) => { const q = 1 - p, s = .4 + .6 * (p > 1 ? 1 + (p - 1) * .35 : p); return { transform: `translate(${r1(dx * q)}px,${r1(dy * q)}px) scale(${r4(s)})` }; });
      try { keep(me, x.animate(kf, { duration: ms, delay: Math.min(110, i * 16), easing: "linear", fill: "backwards" })); } catch (e) { /* */ }
    });
    return true;
  }
  // mbyllja: përmbajtja tretet shpejt, shtresa tkurret drejt kartës pa kërcim (z = 1)
  function out(s) {
    if (still() || lite()) return null;
    const m = play([s.el], { s: sp(1, .88, 420, 1), o: sp(1, 0, 1400, 1, 0, 2e-3) }, (S) => [{ transform: `scale(${r4(S.s.x)})`, opacity: r4(clamp(S.o.x, 0, 1)) }], { fill: "forwards" });
    return m.anims[0] || null;
  }
  // tërhiqe poshtë nga koka për ta mbyllur: gome lart, hedhje me shpejtësi poshtë, përndryshe kthehet duke u lëkundur
  function grab(me, close) {
    const h = me.el.querySelector(".ax-sh-h");
    if (!h || still()) return;
    let id = null, y0 = 0, y = 0, pts = [];
    const vo = (y) => clamp(1 - Math.max(0, y) / 480, .2, 1);
    h.addEventListener("pointerdown", (e) => {
      if (e.button || !e.isPrimary || me.dead || (e.target.closest && e.target.closest("button, a"))) return;
      id = e.pointerId; y = 0;
      if (me.spring) { const S = seek(me.spring); y = S.y.x; cancel(me.spring); me.spring = null; me.el.style.translate = `0 ${r1(y)}px`; }
      y0 = e.clientY - (y >= 0 ? y : -((y / 3) ** 2));
      pts = [[e.timeStamp, y]];
      try { h.setPointerCapture(id); } catch (_) { /* */ }
    });
    h.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id) return;
      const dy = e.clientY - y0;
      y = dy >= 0 ? dy : -Math.sqrt(-dy) * 3;
      me.el.style.translate = `0 ${r1(y)}px`;
      me.veil.style.opacity = String(r4(vo(y)));
      pts.push([e.timeStamp, y]); if (pts.length > 5) pts.shift();
    });
    const up = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      pts.push([e.timeStamp, y]);                  // gishti që ndaloi para lëshimit nuk hedh: shpejtësia vetëm nga 100 ms e fundit
      const b = pts[pts.length - 1], a = pts.find((p) => b[0] - p[0] <= 100) || b, dt = (b[0] - a[0]) / 1000, v = dt > .004 ? (b[1] - a[1]) / dt : 0;
      const v0 = vo(y);
      me.el.style.translate = ""; me.veil.style.opacity = "";
      if (y > 120 || (v > 650 && y > 12)) {
        me.flung = play([me.el, me.veil], { y: sp(y, innerHeight * .9, 160, 1, Math.max(v, 400), .5), o: sp(1, 0, 260, 1, 0, 2e-3) },
          (S) => [{ translate: `0 ${r1(S.y.x)}px`, opacity: r4(clamp(S.o.x, 0, 1)) }, { opacity: r4(clamp(S.o.x, 0, 1) * v0) }], { max: 700 }).anims[0] || null;
        buzz("tick");
        close();
      } else if (Math.abs(y) > .5) {
        me.spring = play([me.el, me.veil], { y: sp(y, 0, 420, .5, v, .3), o: sp(v0, 1, 420, 1, 0, 2e-3) },
          (S) => [{ translate: `0 ${r1(S.y.x)}px` }, { opacity: r4(clamp(S.o.x, 0, 1)) }], { fill: "none" });
        if (y > 40) buzz("tick");
      }
    };
    h.addEventListener("pointerup", up);
    h.addEventListener("pointercancel", up);
  }

  /* ---------- Fletët dalin nga ishulli dhe kthehen në të. Paneli i muzikës rri fiks. ---------- */
  (() => {
    const live = new Map();                                    // fleta e hapur → { card, top, m, on }
    const cardOf = (sh) => sh.querySelector(".sheet-card, .vp-card");
    const isSheet = (n) => n.nodeType === 1 && n.classList.contains("sheet") && n.id !== "musicSheet" && !n.classList.contains("rr-ghost");
    const isOpen = (sh) => isSheet(sh) && !sh.hidden && sh.isConnected && !!cardOf(sh);
    const mid = (b) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
    const look = (S) => [{ transform: `scale(${r4(S.s.x)})` }, { opacity: r4(clamp(S.o.x, 0, 1)) }];
    function aim(sh, card) {
      const r = card.getBoundingClientRect(), I = Isl.box();
      const O = I && I.w > 20 ? mid(I) : { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      card.style.transformOrigin = `${r1(O.x - r.left)}px ${r1(O.y - r.top)}px`;
    }
    function enter(sh) {
      if (live.has(sh)) return;
      const card = cardOf(sh), st = { card, top: card.scrollTop, m: null };
      st.on = () => { st.top = card.scrollTop; };
      live.set(sh, st);
      card.addEventListener("scroll", st.on, { passive: true });
      if (still() || lite()) return;
      aim(sh, card);
      const m = (st.m = play([card, sh], { s: sp(.82, 1, 300, .6), o: sp(0, 1, 600, 1, 0, 2e-3) }, look, { fill: "none" }));
      m.done.then(() => { if (st.m === m) { st.m = null; card.style.transformOrigin = ""; } });
      setTimeout(() => { if (live.get(sh) === st) buzz("tick"); }, 90);
    }
    function leave(sh) {
      const st = live.get(sh); if (!st) return;
      live.delete(sh);
      st.card.removeEventListener("scroll", st.on);
      const S0 = st.m ? seek(st.m) : null;                     // u mbyll pa u hapur plotësisht: vazhdon nga aty ku ishte
      cancel(st.m); st.m = null; st.card.style.transformOrigin = "";
      if (still() || lite() || sh.querySelector("iframe, video, audio, canvas, object, embed")) return;
      const g = sh.cloneNode(true);
      g.hidden = false; g.classList.add("rr-ghost"); g.inert = true; g.setAttribute("aria-hidden", "true");
      g.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));   // id-ja mbetet vetëm te rrënja (për stilin)
      if (sh.isConnected) sh.after(g); else D.body.append(g);
      const card = cardOf(g); if (!card) { g.remove(); return; }
      card.scrollTop = st.top;
      aim(sh, card);
      const m = play([card, g], { s: sp(S0 ? S0.s.x : 1, .88, 420, 1, S0 ? S0.s.v : 0), o: sp(S0 ? clamp(S0.o.x, 0, 1) : 1, 0, 1400, 1, 0, 2e-3) }, look);
      const end = () => g.remove();
      m.done.then(end, end); setTimeout(end, 900);
    }

    function handle(recs) {
      for (const r of recs) {
        if (r.type === "childList") {
          r.addedNodes.forEach((n) => { if (isSheet(n)) { watch(n); if (isOpen(n)) enter(n); } });
          r.removedNodes.forEach((n) => { if (live.has(n)) leave(n); });
        } else if (r.attributeName === "hidden" && isSheet(r.target)) {
          if (isOpen(r.target)) enter(r.target); else if (live.has(r.target)) leave(r.target);
        }
      }
    }
    const mo = new MutationObserver(handle);
    const watched = new WeakSet();
    function watch(sh) { if (!watched.has(sh)) { watched.add(sh); mo.observe(sh, { attributes: true, attributeFilter: ["hidden"] }); } }
    mo.observe(D.body, { childList: true });
    D.querySelectorAll("body > .sheet").forEach((sh) => { if (isSheet(sh)) watch(sh); });
  })();

  window.RR = { isl: Isl, lift, reveal, back, land, after, ready: () => readyP || Promise.resolve(), pour, subs, out, grab, buzz, Spring, play, seek };
})();
