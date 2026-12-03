/* =====================================================================
   Shtresat (Atlas IX)
   Çdo kategori hap nënkategoritë si shtresë mbi faqen: shtresa lind nga karta, merr ngjyrën e saj,
   dhe gjithë ekrani pas saj turbullohet që përmbajtja të lexohet qetë.
   Edhe faqet që hapen nga brenda përmbajtjes dalin si shtresë mbi të mëparshmen (që mbetet pas, e turbulluar);
   «pas» i kthen një nga një. Vetëm në ekranin me një panel (telefon); shiriti poshtë fillon gjithmonë nga e para.
   ===================================================================== */
(() => {
  "use strict";
  const D = document, R = D.documentElement;
  if (/[?&]v8test=1/.test(location.search)) return;     // prova e V8 përdor panelin e saj të brendshëm
  const single = matchMedia("(max-width: 639px)");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const norm = (h) => { h = String(h || "").replace(/^#?\/?/, "#/").split("?")[0]; return h === "#/kreu" ? "#/" : h.replace(/\/$/, "") || "#/"; };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const stack = [];
  // listat e titujve (window.AxLists): hapen si shtresë; përmbajtja e tyre hapet më pas në ekran të plotë
  const listOf = (route) => { if (!route) return null; const L = window.AxLists, k = norm(route); return L && L[k] ? L[k] : window.AxListFor ? window.AxListFor(route) : null; };
  const toneOf = (n) => { const cs = getComputedStyle(n), v = (k) => cs.getPropertyValue(k).trim(), o = {};
    o["--t0"] = v("--t0") || "#5a1c28"; o["--t1"] = v("--t1") || "#33101a"; o["--t2"] = v("--t2") || "#1d0a0f"; o["--t3"] = v("--t3") || "rgb(236,170,120)"; return o; };
  // lista hapet si shtresë; nëse doli faqe (jo listë), hapet si faqe në ekran të plotë mbi këtë
  const goPage = (route, from) => {
    window.__axPageOK = norm(route);   // kjo listë s'ka shtresë: faqja hapet e plotë (app.js nuk e kthen në shtresë)
    if (single.matches) { const rr = from && from.isConnected ? from.getBoundingClientRect() : null;
      pending = { at: performance.now() + 400, from: location.hash, to: route, snap: snap(), rect: rr ? { x: rr.left, y: rr.top, w: rr.width, h: rr.height } : null, sheets: from && from.closest(".ax-sheet") ? sheets.map((q) => q.spec) : null }; }
    location.hash = route;
  };
  const openList = (lz, tone, from, route) => {
    if (from) from.classList.add("ax-wait");
    const end = () => { if (from) from.classList.remove("ax-wait"); };
    return Promise.resolve(lz()).then((sp) => { end(); if (sp) openSheet(Object.assign({}, sp, { tone }), from, false); else if (route) goPage(route, from); })
      .catch(() => { end(); if (route) goPage(route, from); });
  };
  let pending = null, want = false, backTo = null, inRect = null, fwdAt = 0;

  /* ---------- lëvizja e Atlasit IX (js/fjala-motion.js) ----------
     Çdo hapje/mbyllje është një sustë kritike (FjalaMotion.Spring): po ta prekësh në mes, kthehet
     nga aty ku është, me shpejtësinë që ka. Format janë ato të atlasit: sipërfaqe me xhep që lind nga karta,
     degë që hollohen («Degëzimi i radhës») dhe rreshta që hapin vend. */
  const FM = window.FjalaMotion;
  const still = () => calm.matches || !FM;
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
  const sm = (x, a, b) => FM ? FM.smooth(x, a, b) : +(x >= b);
  const bx = (r) => FM.box(r.x, r.y, r.w, r.h);
  // sipërfaqja organike: kutia kalon nga karta te vendi i saj; skaji nga vjen merr një xhep që merr frymë dhe shuhet
  const skin = (from, to, k, edge, pos, rad) => FM.surface(FM.between(from, to, sm(k, 0, .86)), FM.mix(Math.min(24, from.h / 2), rad, sm(k, .2, 1)), edge, 30 * Math.sin(Math.PI * Math.min(1, k)), pos, .34);

  const pane = () => {
    for (const s of [".pane-main", ".pane-list"]) { const p = D.querySelector(s); if (p && p.getClientRects().length && p.clientWidth > 0 && p.childElementCount) return p; }
    return D.querySelector(".pane-list");
  };
  // pamja e faqes që lihet pas: kopje e palëvizshme (pa id, pa media), e vendosur aty ku ishte
  function snap(P) {
    P = P || pane(); if (!P) return null;
    const r = P.getBoundingClientRect(), c = P.cloneNode(true);
    c.removeAttribute("id"); c.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
    c.querySelectorAll("video, audio, iframe, canvas").forEach((e) => e.remove());
    const w = D.createElement("div"); w.className = "ax-under ax-new"; w.inert = true; w.setAttribute("aria-hidden", "true");
    w.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    w.append(c);
    return { w, scroll: P.scrollTop };
  }
  const place = (s) => { D.body.append(s.w); s.w.firstChild.scrollTop = s.scroll; };

  function paint() {
    R.classList.toggle("ax-layered", stack.length > 0);
    stack.forEach((it, i) => { const d = stack.length - 1 - i; it.w.dataset.d = d > 1 ? "x" : String(d); });
  }
  function clearAll() { while (stack.length) stack.pop().w.remove(); paint(); }

  function forward(p) {
    closeSheet(true);
    if (!p.snap) return;
    place(p.snap);
    requestAnimationFrame(() => p.snap.w.classList.remove("ax-new"));
    stack.push({ hash: p.from, w: p.snap.w, scroll: p.snap.scroll, sheets: p.sheets, rect: p.rect });
    want = true; inRect = p.rect; fwdAt = performance.now(); paint();
    setTimeout(() => { if (want) arrive(); }, 900);
  }
  function goBack() {
    const it = stack.pop(), P = pane();
    if (P && !calm.matches) {   // shtresa që lihet zbret poshtë dhe zbulon atë që ishte pas
      const o = snap(P);
      if (o) {
        o.w.classList.remove("ax-new"); o.w.classList.add("ax-out"); place(o);
        if (FM) {
          const W = o.w.offsetWidth, H = o.w.offsetHeight, r0 = o.w.getBoundingClientRect(), to = FM.box(0, 0, W, H);
          const back = it.rect ? FM.box(it.rect.x - r0.left, it.rect.y - r0.top, it.rect.w, it.rect.h) : FM.box(W / 2 - 40, H - 40, 80, 80);
          const a = { s: new FM.Spring(1), draw: (k) => { o.w.style.clipPath = `path("${skin(back, to, k, back.y > H / 2 ? 2 : 0, (back.x + back.w / 2) / W, 0.01)}")`; }, done: () => o.w.remove() };
          a.s.v = -1.2; drive(a, 0);
        } else setTimeout(() => o.w.remove(), 470);
      }
    }
    it.w.remove(); backTo = it; paint();
  }
  function pageIn(P, r) {
    const pr = P.getBoundingClientRect(), W = pr.width, H = pr.height, to = FM.box(0, 0, W, H);
    const from = r ? FM.box(r.x - pr.left, r.y - pr.top, r.w, r.h) : FM.box(W * .1, H * .7, W * .8, H * .3);
    const edge = from.y + from.h / 2 < H / 2 ? 0 : 2, pos = (from.x + from.w / 2) / W;
    const a = { s: new FM.Spring(0), draw: (k) => { P.style.clipPath = k >= 1 ? "" : `path("${skin(from, to, k, edge, pos, 0.01)}")`; }, done: () => { P.style.clipPath = ""; } };
    a.draw(0); drive(a, 1);
  }
  // thirret pasi faqja e re u vizatua (nga FX.arrive)
  function arrive() {
    const P = pane();
    if (want && P && stack.length) {
      want = false;
      if (!still()) pageIn(P, inRect);
    }
    want = false;
    if (backTo) {
      const it = backTo; backTo = null;
      if (P) requestAnimationFrame(() => { P.scrollTop = it.scroll; });
      if (it.sheets && it.sheets.length) { const n = Math.min(depthOf(), it.sheets.length); for (let i = 0; i < n; i++) openSheet(it.sheets[i], null, true); }
    }
  }

  /* ---------- shtresat e nënkategorive (njëra mbi tjetrën) ---------- */
  const sheets = [];
  const depthOf = () => (history.state && history.state.axs) || 0;
  function openSheet(spec, card, instant) {
    const lvl = sheets.length;
    const veil = D.createElement("div"); veil.className = "ax-veil" + (lvl ? " lite" : "");
    // shumë nënkategori → kapsula më kompakte (më pak scroll); titujt e gjatë mbeten në kolonë
    const nIt = spec.items.length, many = nIt > 7 ? (nIt > 14 ? " many lots" : " many") : "";
    const el = D.createElement("section"); el.className = "ax-sheet" + (spec.items.filter((it) => String(it.label || "").length > 34).length > nIt / 2 ? " wide" : "") + many;
    el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", spec.title);
    for (const k in spec.tone) { if (spec.tone[k]) { el.style.setProperty(k, spec.tone[k]); veil.style.setProperty(k, spec.tone[k]); } }
    el.innerHTML = `<header class="ax-sh-h">${spec.sym ? `<i class="ax-sh-sym" aria-hidden="true">${spec.sym}</i>` : ""}<h2>${esc(spec.title)}</h2>`
      + `<button type="button" class="ax-x" aria-label="Mbyll"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button></header><div class="ax-sh-g"></div>`;
    const g = el.querySelector(".ax-sh-g");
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
        const rr = x.getBoundingClientRect();
        if (single.matches) pending = { at: performance.now(), from: location.hash, to: null, snap: snap(), rect: { x: rr.left, y: rr.top, w: rr.width, h: rr.height }, sheets: sheets.map((q) => q.spec) };
        const was = norm(location.hash); closeAll(true); it.invoke();
        // nëse veprimi nuk ndërroi faqen, shtresat nuk mbeten në histori
        if (norm(location.hash) === was && depthOf()) history.replaceState(Object.assign({}, history.state, { axs: 0 }), "", location.href);
      });
      g.append(x);
    });
    sheets.forEach((s) => s.el.classList.add("behind"));
    D.body.append(veil, el);
    const me = { el, veil, spec, hash: norm(location.hash) };
    sheets.push(me);
    veil.addEventListener("click", dismiss);
    el.querySelector(".ax-x").addEventListener("click", dismiss);
    if (!instant) history.pushState({ axs: sheets.length }, "", location.href);
    // vendi: aty ku është karta (lind prej saj), brenda ekranit dhe mbi shiritin
    const H = innerHeight, nav = D.querySelector(".nav"), nb = nav && nav.getClientRects().length ? nav.getBoundingClientRect().top : H;
    const sh = el.offsetHeight, cr = card && card.isConnected ? card.getBoundingClientRect() : null;
    // gjithmonë në qendër të ekranit (mbi shiritin), pavarësisht se ku u prek karta
    const top = Math.max(14 + lvl * 10, (nb - sh) / 2);
    el.style.top = top + "px";
    el.classList.add("on"); veil.classList.add("on");
    if (FM) { el.classList.add("fm"); veil.classList.add("fm"); }
    me.anim = sheetMotion(me, cr, sheets[sheets.length - 2]);
    if (instant) { me.anim.s.seek(1); me.anim.draw(1); me.anim.done(1); } else drive(me.anim, 1);
    setTimeout(() => { const f = el.querySelector(".ax-sub"); if (f && sheets[sheets.length - 1] === me) f.focus({ preventScroll: true }); }, 460);
  }
  // gjeometria e një shtrese: sipërfaqja (clip-path me formën e atlasit), velloja si rreth nga karta,
  // nënkategoritë lindin nga karta njëra pas tjetrës, me degë që hollohen; shtresa poshtë tërhiqet pas
  function sheetMotion(me, cr, under) {
    const el = me.el, veil = me.veil, R = el.getBoundingClientRect(), W = R.width, H = R.height;
    const nil = { s: FM ? new FM.Spring(0) : { x: 0, v: 0, goal: 0, tick() {}, seek(v) { this.x = this.goal = v; } }, draw() {}, done() {} };
    if (!FM) return nil;
    const to = FM.box(0, 0, W, H);
    const from = cr ? FM.box(cr.left - R.left, cr.top - R.top, cr.width, cr.height) : FM.box(W / 2 - 40, H / 2 - 40, 80, 80);
    const edge = from.y + from.h / 2 < H * .35 ? 0 : from.y + from.h / 2 > H * .65 ? 2 : (from.x < W / 2 ? 3 : 1);
    const pos = edge % 2 ? (from.y + from.h / 2) / H : (from.x + from.w / 2) / W;
    const seed = FM.center(from), head = el.querySelector(".ax-sh-h");
    const subs = [...el.querySelectorAll(".ax-sub")].map((x, i) => { const r = x.getBoundingClientRect(); return { x, i, c: [r.left - R.left + r.width / 2, r.top - R.top + r.height / 2] }; });
    // degët: svg brenda shtresës, prapa nënkategorive
    const svg = D.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("class", "ax-necks"); svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("width", W); svg.setAttribute("height", el.scrollHeight);
    const necks = subs.slice(0, 6).map(() => { const p = D.createElementNS("http://www.w3.org/2000/svg", "path"); svg.append(p); return p; });
    el.prepend(svg);
    const ox = cr ? cr.left + cr.width / 2 : innerWidth / 2, oy = cr ? cr.top + cr.height / 2 : innerHeight / 2;
    const reach = Math.hypot(Math.max(ox, innerWidth - ox), Math.max(oy, innerHeight - oy)) + 20;
    const set = (n, k, v) => { if (n.__v !== v) { n.__v = v; n.style.setProperty(k, v); } };
    // vonesa shkallëzohet me numrin e nënkategorive: e fundit mbërrin gjithmonë para k=1 (pa mbetje të ngrira)
    const lag = Math.min(.045, .3 / Math.max(1, subs.length - 1));
    const rest = () => subs.forEach((q) => { q.x.__v = undefined; q.x.style.removeProperty("transform"); q.x.style.removeProperty("clip-path"); });
    return {
      s: new FM.Spring(0),
      draw(k) {
        set(el, "clip-path", k >= 1 ? "none" : `path("${skin(from, to, k, edge, pos, 28)}")`);
        set(veil, "clip-path", `circle(${(reach * sm(k, 0, .72)).toFixed(1)}px at ${ox}px ${oy}px)`);
        if (head) { const z = sm(k, .08, .55); set(head, "clip-path", z >= 1 ? "none" : `inset(0 ${((1 - z) * 50).toFixed(1)}% 0 ${((1 - z) * 50).toFixed(1)}% round 20px)`); }
        subs.forEach((q) => {
          const z = sm(k, .14 + q.i * lag, Math.min(.97, .6 + q.i * lag));
          const dx = (seed[0] - q.c[0]) * (1 - z), dy = (seed[1] - q.c[1]) * (1 - z);
          set(q.x, "transform", z >= 1 ? "none" : `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(${(.3 + .7 * z).toFixed(3)})`);
          set(q.x, "clip-path", z >= 1 ? "none" : `inset(${((1 - z) * 50).toFixed(1)}% round 20px)`);
          const nk = necks[q.i];
          if (nk) { const b = Math.sin(Math.PI * z), c = [seed[0] - (seed[0] - q.c[0]) * z, seed[1] - (seed[1] - q.c[1]) * z];
            nk.setAttribute("d", z > .02 && z < .98 ? FM.neck(seed, c, 9, z) : ""); nk.style.opacity = (b * .55).toFixed(3); }
        });
        if (under) { const u = sm(k, 0, .8); set(under.el, "transform", `translateY(${(-14 * u).toFixed(1)}px) scale(${(1 - .06 * u).toFixed(3)})`); }
      },
      done(k) { if (k >= 1) { svg.remove(); rest(); } else if (k <= 0) { el.remove(); veil.remove(); } },
    };
  }
  function closeTop(instant) {
    const s = sheets.pop(); if (!s) return;
    const prev = sheets[sheets.length - 1]; if (prev) prev.el.classList.remove("behind");
    if (instant || !s.anim || still()) { s.el.remove(); s.veil.remove(); if (prev) prev.el.style.transform = ""; return; }
    s.el.style.pointerEvents = "none"; s.veil.style.pointerEvents = "none";
    s.anim.done = (k) => { if (k <= 0) { s.el.remove(); s.veil.remove(); if (prev) prev.el.style.transform = ""; } };
    drive(s.anim, 0);
  }
  function closeAll(instant) { while (sheets.length) closeTop(instant); }
  const closeSheet = closeAll;
  function dismiss() { if (depthOf() >= sheets.length && sheets.length) history.back(); else closeTop(false); }
  Object.defineProperty(window, "__axSheets", { get: () => sheets.length });

  /* ---------- lidhjet: klikimi brenda përmbajtjes e kthen faqen e re në shtresë ---------- */
  D.addEventListener("click", (e) => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const a = e.target.closest && e.target.closest("a[href^='#']"); if (!a || a.target) return;
    const lz = !a.matches(".back-btn") && !a.closest(".nav, .feed, .ax-under, .ax-sheet") && norm(a.getAttribute("href")) !== norm(location.hash) ? listOf(a.getAttribute("href")) : null;
    if (lz) { e.preventDefault(); e.stopImmediatePropagation(); openList(lz, toneOf(a), a, a.getAttribute("href")); return; }
    if (!single.matches) return;
    if (a.closest(".nav, .feed, .ax-under") || !a.closest(".pane-list, .pane-main, .ax-sheet")) return;
    const to = a.getAttribute("href");
    if (norm(to) === norm(location.hash)) return;
    // «Kthehu» brenda shtresës: kthim i vërtetë në histori (shtresa zbret)
    if (a.matches(".back-btn, [aria-label='Kthehu']")) {
      if (stack.length && norm(to) === norm(stack[stack.length - 1].hash)) { e.preventDefault(); e.stopImmediatePropagation(); history.back(); }
      else if (stack.length && listOf(to) && stack[stack.length - 1].sheets && stack[stack.length - 1].sheets.length) { e.preventDefault(); e.stopImmediatePropagation(); history.back(); }   // kthehesh siç ishe: faqja dhe shtresa e listës
      return;                                       // «Kthehu» nuk hap kurrë shtresë të re
    }
    const src = a.closest(".v8-bud, .door, .ax-sub, .list-item, .lj-card, .kn-card, .tile, li, article") || a, rr = src.getBoundingClientRect();
    pending = { at: performance.now(), from: location.hash, to, snap: snap(), rect: rr.width ? { x: rr.left, y: rr.top, w: rr.width, h: rr.height } : null, sheets: a.closest(".ax-sheet") ? sheets.map((x) => x.spec) : null };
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
    if (!d.closest(".pane-list, .pane-main") || d.closest(".ax-under, [data-still]")) return;
    const ctl = e.target.closest("a, button, input, select, textarea, label"); if (ctl && sum.contains(ctl) && ctl !== sum) return;
    // një dosje që mban vetëm tituj (lidhje te faqe të tjera) hapet si shtresë nënkategorish, jo si listë që zgjatet
    const fs = foldSpec(d, toneOf(sum));
    if (fs) { e.preventDefault(); e.stopImmediatePropagation(); openSheet(fs, sum, false); return; }
    e.preventDefault();
    let a = d.__ax;
    if (!a) {
      a = d.__ax = { s: new FM.Spring(d.open ? 1 : 0), ch: 0,
        draw(k) { const full = d.scrollHeight; d.style.height = (a.ch + (full - a.ch) * k).toFixed(1) + "px"; },
        done(k) { if (k <= 0) d.open = false; d.style.height = ""; d.style.overflow = ""; d.classList.remove("ax-acc"); d.__ax = null; } };
    }
    if (!d.classList.contains("ax-acc")) {
      if (!d.open) { a.ch = d.offsetHeight; d.style.height = a.ch + "px"; d.style.overflow = "hidden"; d.open = true; }
      else { const o = d.open; d.open = false; a.ch = d.offsetHeight; d.open = o; d.style.height = d.offsetHeight + "px"; d.style.overflow = "hidden"; }
      d.classList.add("ax-acc");
    }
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
