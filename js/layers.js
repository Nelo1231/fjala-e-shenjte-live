/* =====================================================================
   Shtresat (Atlas IX)
   Çdo kategori hap nënkategoritë si shtresë mbi faqen, me ngjyrën e kartës; ekrani pas saj errësohet që përmbajtja të lexohet qetë.
   Edhe faqet që hapen nga brenda përmbajtjes mbahen në radhë: «pas» i kthen një nga një, me vendin e leximit siç ishte.
   Lëvizja e faqeve dhe e shtresave është e gjitha te Rrjedha (js/rrjedha.js, window.RR): derdhen nga ishulli dhe kthehen në të.
   Kur Rrjedha nuk lëviz (html.lite, «lëvizje e reduktuar»), ndërrimi është i menjëhershëm.
   Vetëm në ekranin me një panel (telefon); shiriti poshtë fillon gjithmonë nga e para.
   ===================================================================== */
(() => {
  "use strict";
  const D = document, R = D.documentElement;
  const single = matchMedia("(max-width: 639px)");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const norm = (h) => { h = String(h || "").replace(/^#?\/?/, "#/").split("?")[0]; return h === "#/kreu" ? "#/" : h.replace(/\/$/, "") || "#/"; };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const stack = [];
  // listat e titujve (window.AxLists): hapen si shtresë; përmbajtja e tyre hapet më pas në ekran të plotë
  const listOf = (route) => { if (!route) return null; const L = window.AxLists, k = norm(route); return L && L[k] ? L[k] : window.AxListFor ? window.AxListFor(route) : null; };
  // burimi i shtresës (kur s'ka ishull): rrethi i kartës (simboli), nëse ka; përndryshe vetë karta
  const srcBox = (n) => { const c = n && n.querySelector && n.querySelector(".v8-sym, [data-bud]"); const r = (c && c.getClientRects().length ? c : n).getBoundingClientRect(); return r; };
  const toneOf = (n) => { const cs = getComputedStyle(n), v = (k) => cs.getPropertyValue(k).trim(), o = {};
    o["--t0"] = v("--t0") || "#5a1c28"; o["--t1"] = v("--t1") || "#33101a"; o["--t2"] = v("--t2") || "#1d0a0f"; o["--t3"] = v("--t3") || "rgb(236,170,120)"; return o; };
  // lista hapet si shtresë; nëse doli faqe (jo listë), hapet si faqe në ekran të plotë mbi këtë
  const goPage = (route, from) => {
    window.__axPageOK = norm(route);   // kjo listë s'ka shtresë: faqja hapet e plotë (app.js nuk e kthen në shtresë)
    if (single.matches) pending = { at: performance.now() + 400, from: location.hash, to: route, scroll: scrollOf(), tone: from && from.isConnected ? toneOf(from) : null, sheets: from && from.closest(".ax-sheet") ? sheets.map((q) => q.spec) : null };
    location.hash = route;
  };
  // lista hapet si shtresë që në kuadrin e prekjes: kapsula (me titullin e kartës) lind menjëherë dhe nënkategoritë
  // mbushen kur vijnë të dhënat; nëse doli faqe (jo listë), kapsula hiqet pa gjurmë dhe faqja hapet në ekran të plotë
  const openList = (lz, tone, from, route) => {
    if (from) from.classList.add("ax-wait");
    const end = () => { if (from) from.classList.remove("ax-wait"); };
    let me = null, settled = false;
    let label = from ? clean((from.querySelector(":scope > b, :scope > strong, .gzc-t, .mtf-t, b, strong") || from).textContent) : "";
    if (label.length > 60) label = "";
    // të dhënat që janë gati (cache) mbërrijnë para kuadrit: atëherë shtresa hapet e plotë, pa kapsulë bosh
    if (label) requestAnimationFrame(() => { if (!settled) me = openSheet({ title: label, sym: "", tone, items: null }, from, false); });
    const fail = () => { settled = true; end(); if (me && !me.dead) drop(me); if (route) goPage(route, from); };
    return Promise.resolve().then(lz).then((sp) => {
      if (!sp) return fail();
      settled = true; end();
      const spec = Object.assign({}, sp, { tone });
      if (!me) openSheet(spec, from, false); else if (!me.dead) fill(me, spec, false, false);
      if (!me || !me.dead) { const c = window.FSStatistika?.category(route); if (c) window.FSStatistika.enter(c); }
    }, fail);
  };
  let pending = null, want = false, backTo = null, fwdAt = 0;

  /* ---------- lëvizja ----------
     Faqet dhe shtresat lëvizin vetëm me Rrjedhën; kur ajo nuk lëviz, gjithçka ndodh menjëherë. Shtresa që mbyllet
     në mes të hapjes kthehet nga aty ku është. Susta e FjalaMotion mbetet vetëm për dosjet që hapen në vend (details). */
  const FM = window.FjalaMotion;
  const still = () => calm.matches || !FM;
  const lite = () => R.classList.contains("lite");
  const OUT = "cubic-bezier(.2,.8,.25,1)";
  const anim = (el, kf, o) => { try { return el && el.animate ? el.animate(kf, o) : null; } catch (e) { return null; } };
  const live = new Set(); let raf = 0, last = 0;
  function loop(now) {
    const dt = last ? (now - last) / 1000 : 1 / 60; last = now;
    for (const a of [...live]) {
      a.s.tick(dt, a.s.goal ? 1.3 : 1.8);           // hapja e qetë, mbyllja më e shpejtë
      if (Math.abs(a.s.x - a.s.goal) < .003 && Math.abs(a.s.v) < .03) { a.s.x = a.s.goal; a.s.v = 0; }
      a.draw(a.s.x);
      if (a.s.x === a.s.goal && !a.s.v) { live.delete(a); if (a.done) a.done(a.s.x); }
    }
    raf = live.size ? requestAnimationFrame(loop) : (last = 0, 0);
  }
  function drive(a, goal) {
    a.s.goal = goal;
    if (still()) { live.delete(a); a.s.x = goal; a.s.v = 0; a.draw(goal); if (a.done) a.done(goal); return; }
    live.add(a); if (!raf) { last = 0; raf = requestAnimationFrame(loop); }
  }

  const pane = () => {
    for (const s of [".pane-main", ".pane-list"]) { const p = D.querySelector(s); if (p && p.getClientRects().length && p.clientWidth > 0 && p.childElementCount) return p; }
    return D.querySelector(".pane-list");
  };
  const scrollOf = () => { const P = pane(); return P ? P.scrollTop : null; };

  // radha e faqeve (telefon): për secilën mbahet vetëm rruga, vendi i leximit, ngjyra dhe shtresat që ishin hapur
  function paint() { R.classList.toggle("ax-layered", stack.length > 0); }
  function clearAll() { stack.length = 0; paint(); }

  function forward(p) {
    closeSheet(true);
    if (p.scroll == null) return;
    stack.push({ hash: p.from, scroll: p.scroll, sheets: p.sheets, tone: p.tone });
    want = true; fwdAt = performance.now(); paint();
    if (window.RR) RR.lift(null, p.tone);           // Rrjedha: ishulli derdh faqen e re në kuadrin e prekjes
    setTimeout(() => { if (want) arrive(); }, 900);
  }
  let backIn = false;
  function goBack() {
    const it = stack.pop(), P = pane();
    if (P && window.RR && RR.back(P, null, it.tone)) backIn = true;   // Rrjedha: rrjedha mbulon, pastaj mblidhet në ishull (te arrive)
    backTo = it; paint();
  }
  // thirret pasi faqja e re u vizatua (nga FX.arrive)
  function arrive() {
    const P = pane(), RR = window.RR;
    if (want && P && stack.length && RR) RR.reveal(P);   // Rrjedha: përmbajtja del nga ishulli
    want = false;
    if (backTo) {
      const it = backTo; backTo = null;
      if (P) { if (it.scroll) P.scrollTop = it.scroll; requestAnimationFrame(() => { P.scrollTop = it.scroll; }); }
      if (P && backIn && RR) RR.land(P);
      if (it.sheets && it.sheets.length) { const n = Math.min(depthOf(), it.sheets.length); for (let i = 0; i < n; i++) openSheet(it.sheets[i], null, true); }
    }
    backIn = false;
    if (RR) RR.after(P);
  }

  /* ---------- shtresat e nënkategorive (njëra mbi tjetrën) ---------- */
  const sheets = [];
  const depthOf = () => (history.state && history.state.axs) || 0;
  const UNDER = "translateY(-14px) scale(.94)";
  const keep = (me, a) => { if (a) me.anims.push(a); return a; };
  function openSheet(spec, card, instant) {
    const lvl = sheets.length, cr = card && card.isConnected ? srcBox(card) : null;   // lexim para shkrimeve (rrethi i kartës, nëse ka)
    const veil = D.createElement("div"); veil.className = "ax-veil on fm" + (lvl ? " lite" : "");
    const el = D.createElement("section"); el.className = "ax-sheet on fm";
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", spec.title);
    for (const k in spec.tone) { if (spec.tone[k]) { el.style.setProperty(k, spec.tone[k]); veil.style.setProperty(k, spec.tone[k]); } }
    el.innerHTML = `<header class="ax-sh-h">${spec.sym ? `<i class="ax-sh-sym" aria-hidden="true">${spec.sym}</i>` : ""}<h2>${esc(spec.title)}</h2>`
      + `<button type="button" class="ax-x" aria-label="Mbyll"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button></header><div class="ax-sh-g"></div>`;
    const under = sheets[lvl - 1];
    sheets.forEach((s) => s.el.classList.add("behind"));
    D.body.append(veil, el);
    const me = { el, veil, spec, hash: norm(location.hash), cr, anims: [], pushed: !!instant, top: null };
    sheets.push(me);
    veil.addEventListener("click", dismiss);
    el.querySelector(".ax-x").addEventListener("click", dismiss);
    if (window.RR) RR.grab(me, dismiss);              // Rrjedha: koka tërhiqet poshtë për ta mbyllur
    if (spec.items) fill(me, spec, instant, true); else center(me);
    const poured = !instant && !still() && pour(me);
    // shtresa e mëparshme shtyhet pak pas: rrëshqet vetëm kur Rrjedha derdh të renë, përndryshe menjëherë
    if (under) { under.el.style.transform = UNDER; if (poured) anim(under.el, [{ transform: "none" }, { transform: UNDER }], { duration: 160, easing: OUT }); }
    setTimeout(() => focusFirst(me), 170);
    return me;
  }
  const focusFirst = (me) => { const f = me.el.querySelector(".ax-sub"); if (f && !me.dead && sheets[sheets.length - 1] === me && !me.el.contains(D.activeElement)) f.focus({ preventScroll: true }); };
  // vendi: gjithmonë në qendër të ekranit (mbi shiritin), pavarësisht se ku u prek karta
  function center(me) {
    const el = me.el, lvl = Math.max(0, sheets.indexOf(me)), H = innerHeight, nav = D.querySelector(".nav");
    const nb = nav && nav.getClientRects().length ? nav.getBoundingClientRect().top : H;
    me.top = Math.max(14 + lvl * 10, (nb - el.offsetHeight) / 2);
    el.style.top = me.top + "px";
  }
  // nënkategoritë (mund të vijnë pas kapsulës, kur mbërrijnë të dhënat)
  function fill(me, spec, instant, first) {
    const el = me.el, g = el.querySelector(".ax-sh-g"), h2 = el.querySelector(".ax-sh-h h2");
    me.spec = spec; el.setAttribute("aria-label", spec.title);
    if (h2.textContent !== spec.title) h2.textContent = spec.title;
    if (spec.sym && !el.querySelector(".ax-sh-sym")) h2.insertAdjacentHTML("beforebegin", `<i class="ax-sh-sym" aria-hidden="true">${spec.sym}</i>`);
    // shumë nënkategori → kapsula më kompakte (më pak scroll); titujt e gjatë mbeten në kolonë
    const nIt = spec.items.length;
    el.classList.toggle("wide", spec.items.filter((it) => String(it.label || "").length > 34).length > nIt / 2);
    el.classList.toggle("many", nIt > 7); el.classList.toggle("lots", nIt > 14);
    const frag = D.createDocumentFragment();
    spec.items.forEach((it, i) => {
      const sub = it.children ? Object.assign({ tone: spec.tone }, it.children) : !it.invoke && it.route && window.AxLayers.resolve ? window.AxLayers.resolve(it.route, spec.tone) : null;
      const lz = !sub && !it.invoke ? listOf(it.route) : null;
      const x = D.createElement(it.route && !sub && !lz ? "a" : "button"); x.className = "ax-sub" + (sub || (lz && lz.known !== false) ? " has-sub" : ""); x.style.setProperty("--i", i);
      if (x.tagName === "A") x.href = it.route; else x.type = "button";
      x.innerHTML = `<i class="ax-sub-i" aria-hidden="true">${it.icon || ""}</i><span>${esc(it.label)}</span>${sub ? `<b class="ax-sub-n" aria-hidden="true">${sub.items.length}</b>` : it.badge != null && it.badge !== "" ? `<b class="ax-sub-n ax-sub-d">${esc(String(it.badge))}</b>` : ""}`;
      if (lz) x.addEventListener("click", () => openList(lz, spec.tone, x, it.route));
      else if (sub) x.addEventListener("click", () => openSheet(sub, x, false));   // nënkategoria ka të vetat: shtresë e re sipër
      else if (it.invoke) x.addEventListener("click", (ev) => {
        ev.preventDefault();
        // edhe veprimet (jo lidhjet) e hapin faqen si shtresë mbi këtë, që «Kthehu» të rikthejë shtresën
        if (single.matches) pending = { at: performance.now(), from: location.hash, to: null, scroll: scrollOf(), tone: spec.tone, sheets: sheets.map((q) => q.spec) };
        const was = norm(location.hash); closeAll(true); it.invoke();
        // nëse veprimi nuk ndërroi faqen, shtresat nuk mbeten në histori
        if (norm(location.hash) === was && depthOf()) history.replaceState(Object.assign({}, history.state, { axs: 0 }), "", location.href);
      });
      frag.append(x);
    });
    g.append(frag);
    if (!me.pushed) { me.pushed = true; history.pushState(Object.assign({}, history.state, { axs: sheets.indexOf(me) + 1 }), "", location.href); }
    center(me);
    if (!instant && !still()) subsIn(me);
    if (!first) focusFirst(me);
  }
  // nënkategoritë derdhen nga ishulli njëra pas tjetrës (Rrjedha); përndryshe shfaqen menjëherë
  function subsIn(me) {
    if (lite() || !window.RR) return;
    const subs = [...me.el.querySelectorAll(".ax-sub")].slice(0, 16), c = me.cr;
    const rs = subs.map((x) => x.getBoundingClientRect());     // të gjitha leximet bashkë, pastaj vetëm animacione
    const sx = c ? c.left + c.width / 2 : innerWidth / 2, sy = c ? c.top + c.height / 2 : me.top + 40;
    RR.subs(me, subs, rs, sx, sy, keep);
  }
  // shtresa derdhet nga ishulli (Rrjedha) dhe velloja errësohet bashkë me të; false = pa lëvizje (shfaqet menjëherë)
  function pour(me) {
    const ra = window.RR && RR.pour(me);
    if (!ra) return false;
    me.main = keep(me, ra);
    me.veilA = keep(me, anim(me.veil, [{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: "ease-out" }));
    return true;
  }
  // kapsula që s'u bë listë hiqet pa gjurmë (nuk ka hyrë në histori)
  function drop(me) {
    if (sheets[sheets.length - 1] === me) { closeTop(true); return; }
    const i = sheets.indexOf(me); if (i >= 0) sheets.splice(i, 1);
    me.dead = true; me.el.remove(); me.veil.remove();
  }
  function closeTop(instant) {
    const s = sheets.pop(); if (!s) return;
    s.dead = true;
    const outs = [];
    if (!instant && !still()) {
      if (s.flung) outs.push(s.flung);                // Rrjedha: u hodh poshtë me gisht; mbaron vetë
      else {
        for (const a of s.anims) if (a.playState === "running") { a.playbackRate = -2; outs.push(a); }   // në mes të hapjes: kthehet nga aty ku është
        if (!s.main || s.main.playState !== "running") { const o = window.RR && RR.out(s); if (o) outs.push(o); }   // Rrjedha: tkurret pa kërcim
        if (outs.length && (!s.veilA || s.veilA.playState !== "running")) outs.push(anim(s.veil, [{ opacity: 1 }, { opacity: 0 }], { duration: 130, easing: "linear", fill: "forwards" }));
      }
    }
    const prev = sheets[sheets.length - 1];
    if (prev) {
      prev.el.classList.remove("behind");
      const t = prev.el.style.transform; prev.el.style.transform = "";
      if (t && outs.length) anim(prev.el, [{ transform: t }, { transform: "none" }], { duration: 140, easing: OUT });
    }
    const kill = () => { s.el.remove(); s.veil.remove(); };
    const run = outs.filter(Boolean);
    if (!run.length) { kill(); return; }               // pa Rrjedhë: mbyllet menjëherë
    s.el.style.pointerEvents = "none"; s.veil.style.pointerEvents = "none";
    const t = setTimeout(kill, s.flung ? 760 : 320);
    Promise.all(run.map((a) => a.finished.catch(() => {}))).then(() => { clearTimeout(t); kill(); });
  }
  function closeAll(instant) { while (sheets.length) closeTop(instant); }
  const closeSheet = closeAll;
  function dismiss() { if (depthOf() >= sheets.length && sheets.length) history.back(); else closeTop(false); }
  Object.defineProperty(window, "__axSheets", { get: () => sheets.length });

  /* ---------- lidhjet: klikimi brenda përmbajtjes e vë faqen e re në radhë ---------- */
  D.addEventListener("click", (e) => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const a = e.target.closest && e.target.closest("a[href^='#']"); if (!a || a.target) return;
    const lz = !a.matches(".back-btn") && !a.closest(".nav, .feed, .ax-sheet") && norm(a.getAttribute("href")) !== norm(location.hash) ? listOf(a.getAttribute("href")) : null;
    if (lz) { e.preventDefault(); e.stopImmediatePropagation(); openList(lz, toneOf(a), a, a.getAttribute("href")); return; }
    if (!single.matches) return;
    if (a.closest(".nav, .feed") || !a.closest(".pane-list, .pane-main, .ax-sheet")) return;
    const to = a.getAttribute("href");
    if (norm(to) === norm(location.hash)) return;
    // «Kthehu» brenda shtresës: kthim i vërtetë në histori (shtresa zbret)
    if (a.matches(".back-btn, [aria-label='Kthehu']")) {
      if (stack.length && norm(to) === norm(stack[stack.length - 1].hash)) { e.preventDefault(); e.stopImmediatePropagation(); history.back(); }
      else if (stack.length && stack[stack.length - 1].sheets && stack[stack.length - 1].sheets.length) { e.preventDefault(); e.stopImmediatePropagation(); history.back(); }   // faqja u hap nga një shtresë nënkategorish: «Kthehu» kthen aty, me shtresat siç ishin (jo te faqja e vjetër)
      return;                                       // «Kthehu» nuk hap kurrë shtresë të re
    }
    const src = a.closest(".v8-bud, .door, .ax-sub, .list-item, .lj-card, .kn-card, .tile, li, article") || a;
    pending = { at: performance.now(), from: location.hash, to, scroll: scrollOf(), tone: window.RR ? toneOf(src) : null, sheets: a.closest(".ax-sheet") ? sheets.map((x) => x.spec) : null };
  }, true);

  addEventListener("popstate", () => {
    const top = sheets[sheets.length - 1];
    if (top && norm(location.hash) === top.hash) while (sheets.length > depthOf()) closeTop(sheets.length - 1 > depthOf());
  });
  addEventListener("hashchange", () => {
    if (sheets.length) closeAll(true);
    const h = norm(location.hash);
    if (!single.matches) { pending = null; clearAll(); return; }
    if (stack.length && norm(stack[stack.length - 1].hash) === h) { pending = null; goBack(); return; }
    if (pending && performance.now() - pending.at < 1600 && (!pending.to || norm(pending.to) === h) && norm(pending.from) !== h) { const p = pending; pending = null; forward(p); return; }
    if (stack.length && performance.now() - fwdAt < 1600) return;   // faqja sapo u hap dhe e zëvendësoi rrugën e vet (ridrejtim)
    pending = null; clearAll();
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && sheets.length) dismiss(); });

  /* ---------- «Hapësirë mes rreshtave» (atlasi, familja 6): një listë që hapet në vend largon rreshtat poshtë
     dhe zbulon përmbajtjen me sustë; mbyllja kthehet nga aty ku është. Ngjarja «toggle» mbetet ajo e zakonshme. */
  D.addEventListener("click", (e) => {
    if (e.button || e.defaultPrevented || still()) return;
    const sum = e.target.closest && e.target.closest("summary"), d = sum && sum.parentElement;
    if (!d || d.tagName !== "DETAILS" || d.querySelector(":scope > summary") !== sum) return;
    if (!d.closest(".pane-list, .pane-main") || d.closest("[data-still]")) return;
    const ctl = e.target.closest("a, button, input, select, textarea, label"); if (ctl && sum.contains(ctl) && ctl !== sum) return;
    // një dosje që mban vetëm tituj (lidhje te faqe të tjera) hapet si shtresë nënkategorish, jo si listë që zgjatet
    const fs = foldSpec(d, toneOf(sum));
    if (fs) { e.preventDefault(); e.stopImmediatePropagation(); openSheet(fs, sum, false); return; }
    if (lite()) return;                              // telefonat e dobët: hapja e zakonshme e shfletuesit, pa lëvizje
    e.preventDefault();
    let a = d.__ax;
    if (!a) {
      a = d.__ax = { s: new FM.Spring(d.open ? 1 : 0), ch: 0,
        draw(k) { d.style.height = (a.ch + (a.full - a.ch) * k).toFixed(1) + "px"; },
        done(k) { if (k <= 0) d.open = false; d.style.height = ""; d.style.overflow = ""; d.classList.remove("ax-acc"); d.__ax = null; } };
    }
    if (!d.classList.contains("ax-acc")) {
      if (!d.open) { a.ch = d.offsetHeight; d.style.height = a.ch + "px"; d.style.overflow = "hidden"; d.open = true; }
      else { const o = d.open; d.open = false; a.ch = d.offsetHeight; d.open = o; d.style.height = d.offsetHeight + "px"; d.style.overflow = "hidden"; }
      d.classList.add("ax-acc");
    }
    a.full = d.scrollHeight;                         // një lexim në fillim; kuadrot e lëvizjes vetëm shkruajnë
    drive(a, a.s.goal >= 1 || (a.s.goal === 0 && a.s.x === 1 && d.open) ? 0 : 1);
  });
  /* Dosjet e titujve → shtresa: summary = titulli; lidhjet = nënkategoritë; dosjet brenda = shtresa të tjera sipër.
     Dosjet me tekst (lutje, shpjegime) ose me fusha mbeten si më parë. */
  const clean = (t) => String(t || "").replace(/[›»▸▾]/g, "").replace(/\s+/g, " ").trim();
  function foldSpec(d, tone, deep) {
    if (d.matches("[data-still], [data-fold='open']") || d.querySelector("input, select, textarea, audio, video, iframe")) return null;
    const sum = d.querySelector(":scope > summary"); if (!sum) return null;
    const body = [...d.children].filter((n) => n !== sum);
    const own = (n) => n.parentElement.closest("details") === d;
    const all = body.flatMap((x) => [x, ...x.querySelectorAll("*")]);
    const links = all.filter((n) => n.matches("a[href^='#/'], button.site-link") && own(n));
    const subs = all.filter((n) => n.tagName === "DETAILS" && n.parentElement.closest("details") === d);
    if (links.length + subs.length < 2) return null;
    const rest = d.cloneNode(true); rest.querySelector(":scope > summary").remove(); rest.querySelectorAll("a, button, details, svg, i, em, small").forEach((n) => n.remove());
    if (clean(rest.textContent).length > 40) return null;
    const head = sum.querySelector("b, strong, h2, h3, h4") || sum;
    const items = [];
    for (const n of all) {
      if (links.includes(n)) {
        const lab = clean((n.querySelector("span, b, strong") || n).textContent), em = n.querySelector(":scope > em");
        const ic = n.querySelector(":scope > svg, :scope > i > svg, :scope > img");
        if (!lab) continue;
        items.push(n.tagName === "A" ? { route: n.getAttribute("href"), label: lab, icon: ic ? ic.outerHTML : "", badge: em ? clean(em.textContent) : "" }
          : { label: lab, icon: ic ? ic.outerHTML : "", invoke: () => n.click() });
      } else if (subs.includes(n)) {
        const c = foldSpec(n, tone, true), sh = n.querySelector(":scope > summary");
        if (c) items.push({ label: c.title, icon: c.sym, children: c });
        else if (sh) items.push({ label: clean((sh.querySelector("b, strong") || sh).textContent), icon: "", invoke: () => { n.open = true; n.scrollIntoView({ block: "start" }); } });
      }
    }
    if (items.length < (deep ? 1 : 2)) return null;
    const sym = sum.querySelector(":scope > svg, :scope > i > svg");
    return { title: clean(head.textContent), sym: sym ? sym.outerHTML : "", tone, items };
  }
  single.addEventListener?.("change", () => { if (!single.matches) { closeSheet(true); clearAll(); } });

  // një rrugë që është vetë grup (p.sh. #/leximet) hapet si shtresë e re, jo si faqe
  const resolve = (route, tone) => {
    const parts = String(route || "").replace(/^#\//, "").split("/"); if (parts.length > 1) return null;
    const g = window.FSX && window.FSX.groups && window.FSX.groups[parts[0]]; if (!g) return null;
    return { title: g[0], sym: "", tone, items: g[1].map((x) => ({ route: "#/" + x[0], label: x[2], icon: window.FSX.icon && window.FSX.icon(x[1]) })) };
  };
  const openRoute = (route) => {
    const lz = listOf(route); if (!lz) return false;
    const P = pane(), k = norm(route);
    const card = P ? [...P.querySelectorAll("a[href^='#']")].find((a) => norm(a.getAttribute("href")) === k) : null;
    const from = card ? (card.closest(".v8-bud, .door, .tile, .game-cta") || card) : null;
    openList(lz, toneOf(from || P || D.body), from, route);
    return true;
  };
  window.AxLayers = { resolve, openRoute, sheet: (spec, card) => openSheet(spec, card, false), close: () => dismiss(), arrive, get depth() { return stack.length; }, get sheets() { return sheets.length; } };
})();
