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
  // burimi i çdo hapjeje/mbylljeje: rrethi i kartës (simboli), nëse ka; përndryshe vetë karta
  const srcBox = (n) => { const c = n && n.querySelector && n.querySelector(".v8-sym, [data-bud]"); const r = (c && c.getClientRects().length ? c : n).getBoundingClientRect(); return r; };
  const toneOf = (n) => { const cs = getComputedStyle(n), v = (k) => cs.getPropertyValue(k).trim(), o = {};
    o["--t0"] = v("--t0") || "#5a1c28"; o["--t1"] = v("--t1") || "#33101a"; o["--t2"] = v("--t2") || "#1d0a0f"; o["--t3"] = v("--t3") || "rgb(236,170,120)"; return o; };
  // lista hapet si shtresë; nëse doli faqe (jo listë), hapet si faqe në ekran të plotë mbi këtë
  const goPage = (route, from) => {
    window.__axPageOK = norm(route);   // kjo listë s'ka shtresë: faqja hapet e plotë (app.js nuk e kthen në shtresë)
    if (single.matches) { const rr = from && from.isConnected ? srcBox(from) : null;
      pending = { at: performance.now() + 400, from: location.hash, to: route, snap: snap(), rect: rr ? { x: rr.left, y: rr.top, w: rr.width, h: rr.height } : null, sheets: from && from.closest(".ax-sheet") ? sheets.map((q) => q.spec) : null }; }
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
    }, fail);
  };
  let pending = null, want = false, backTo = null, inRect = null, fwdAt = 0;

  /* ---------- lëvizja ----------
     Hapjet dhe mbylljet janë animacione të shfletuesit (Web Animations) vetëm me transform, opacity dhe clip-path inset():
     nisin në kuadrin e prekjes, mbarojnë brenda ~200 ms dhe nuk lexojnë faqen gjatë lëvizjes. Mbyllja në mes të hapjes
     kthehet nga aty ku është. Te telefonat e dobët (html.lite): vetëm rrëshqitje/shkallëzim ≤160 ms.
     Susta e FjalaMotion mbetet vetëm për dosjet që hapen në vend (details). */
  const FM = window.FjalaMotion;
  const still = () => calm.matches || !FM;
  const lite = () => R.classList.contains("lite");
  const coarse = matchMedia("(pointer: coarse)");   // telefonat: pa kopje të faqes së vjetër gjatë kalimit
  const OUT = "cubic-bezier(.2,.8,.25,1)", POUR = "cubic-bezier(.3,1.2,.45,1)", IN = "cubic-bezier(.55,0,.8,.35)";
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
  /* Pamja e faqes që lihet pas: vetëm pjesa që shihet kopjohet e plotë; elementet jashtë ekranit mbeten kuti bosh
     me përmasat e veta (që gjithçka të qëndrojë në vend), pa media dhe pa id. Te html.lite: vetëm një sfond (pa kopje). */
  const NOCOPY = /^(VIDEO|AUDIO|IFRAME|CANVAS|SCRIPT|STYLE|TEMPLATE|NOSCRIPT)$/, HTMLNS = "http://www.w3.org/1999/xhtml";
  const textIn = (n) => { for (const t of n.childNodes) if (t.nodeType === 3 && t.data.trim()) return true; return false; };
  function slim(src, top, bot, W, depth) {
    const c = src.cloneNode(false);
    for (const n of src.childNodes) {
      if (n.nodeType === 3) { c.appendChild(n.cloneNode(false)); continue; }
      if (n.nodeType !== 1 || NOCOPY.test(n.tagName)) continue;
      const b = n.getBoundingClientRect();                       // vetëm lexime: asnjë shkrim në faqe gjatë kopjimit
      if (!b.width && !b.height) { if (n.firstElementChild && depth < 8) c.appendChild(slim(n, top, bot, W, depth + 1)); continue; }
      if (b.bottom < top || b.top > bot || b.right < 0 || b.left > W) {
        const s = n.cloneNode(false);
        if (s.style) s.style.cssText += `;width:${b.width}px;height:${b.height}px;min-width:0;min-height:0;max-height:none;box-sizing:border-box;overflow:hidden`;
        c.appendChild(s);
      } else if (depth < 8 && b.height > bot - top && n.childElementCount > 1 && n.namespaceURI === HTMLNS && !textIn(n)) c.appendChild(slim(n, top, bot, W, depth + 1));
      else c.appendChild(n.cloneNode(true));
    }
    return c;
  }
  function snap(P) {
    P = P || pane(); if (!P) return null;
    const r = P.getBoundingClientRect(), y = P.scrollTop;
    const w = D.createElement("div"); w.className = "ax-under ax-new"; w.inert = true; w.setAttribute("aria-hidden", "true");
    w.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    if (lite() || coarse.matches) { w.classList.add("ax-ph"); w.append(D.createElement("div")); return { w, scroll: y, r }; }
    const c = slim(P, Math.max(r.top, 0) - 80, Math.min(r.bottom, innerHeight) + 80, innerWidth, 0);
    c.removeAttribute("id"); c.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
    w.append(c);
    return { w, scroll: y, r };
  }
  const place = (s) => { D.body.append(s.w); if (s.scroll) s.w.firstChild.scrollTop = s.scroll; };
  // faqja që lihet pas mbulohet plotësisht nga e reja: pasi mbaron hyrja fshihet (pa turbullim që vizatohet kot)
  const rest = () => stack.forEach((it) => it.w.classList.add("ax-rest"));

  function paint() {
    R.classList.toggle("ax-layered", stack.length > 0);
    stack.forEach((it, i) => { const d = stack.length - 1 - i; it.w.dataset.d = d > 1 ? "x" : String(d); });
  }
  function clearAll() { while (stack.length) stack.pop().w.remove(); paint(); }

  function forward(p) {
    closeSheet(true);
    if (!p.snap) return;
    rest();
    place(p.snap);
    requestAnimationFrame(() => p.snap.w.classList.remove("ax-new"));
    stack.push({ hash: p.from, w: p.snap.w, scroll: p.snap.scroll, sheets: p.sheets, rect: p.rect });
    want = true; inRect = p.rect; fwdAt = performance.now(); paint();
    setTimeout(() => { if (want) arrive(); }, 900);
  }
  const insetTo = (b, r0) => `inset(${Math.max(0, b.y - r0.top).toFixed(0)}px ${Math.max(0, r0.left + r0.width - b.x - b.w).toFixed(0)}px ${Math.max(0, r0.top + r0.height - b.y - b.h).toFixed(0)}px ${Math.max(0, b.x - r0.left).toFixed(0)}px round 24px)`;
  let backIn = false;
  function goBack() {
    const it = stack.pop(), P = pane();
    if (P && !calm.matches) {
      if (lite() || coarse.matches) backIn = true;   // pa kopje (telefonat, lite): faqja e rikthyer ngrihet vetë (te arrive)
      else {                                       // faqja që lihet tkurret mbrapsht në kartën nga lindi dhe zbulon atë që ishte pas
        const o = snap(P);
        if (o) {
          o.w.classList.remove("ax-new"); o.w.classList.add("ax-out"); o.w.style.animation = "none"; place(o);
          const kf = it.rect ? [{ clipPath: "inset(0px 0px 0px 0px round 0px)", opacity: 1 }, { clipPath: insetTo(it.rect, o.r), opacity: 1, offset: .8 }, { clipPath: insetTo(it.rect, o.r), opacity: 0 }]
            : [{ transform: "none" }, { transform: "translateY(100%)" }];
          const a = anim(o.w, kf, { duration: 170, easing: IN, fill: "forwards" });
          const t = setTimeout(() => o.w.remove(), 360);
          if (a) a.finished.then(() => { clearTimeout(t); o.w.remove(); }, () => {});
        }
      }
    }
    it.w.remove(); backTo = it; paint();
  }
  // hyrja e faqes së re: derdhet nga karta (clip-path inset që zgjerohet), ose te html.lite shkallëzim i shkurtër nga karta
  let pin = null;
  function pageIn(P, r) {
    if (pin) { try { pin.cancel(); } catch (e) { /* */ } }
    const pr = P.getBoundingClientRect();          // një lexim i vetëm, para çdo shkrimi
    if (lite() || coarse.matches) {   // telefonat: vetëm transform (pa clip-path që rivizaton faqen në çdo kuadër)
      const ox = r ? r.x + r.w / 2 - pr.left : pr.width / 2, oy = r ? Math.min(r.y + r.h / 2 - pr.top, innerHeight - pr.top) : pr.height * .7, o = `${ox.toFixed(0)}px ${oy.toFixed(0)}px`;
      pin = anim(P, [{ transform: "scale(.94)", transformOrigin: o }, { transform: "none", transformOrigin: o }], { duration: 150, easing: OUT });
    } else {
      const H = Math.min(pr.height, innerHeight - pr.top);
      const b = r || { x: pr.left + pr.width * .1, y: pr.top + H * .7, w: pr.width * .8, h: H * .3 };
      pin = anim(P, [{ clipPath: insetTo(b, pr) }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }], { duration: 190, easing: OUT });
    }
    const a = pin;
    if (a) a.finished.then(() => { if (pin === a) pin = null; rest(); }, () => {}); else rest();
  }
  // thirret pasi faqja e re u vizatua (nga FX.arrive)
  function arrive() {
    const P = pane();
    if (want && P && stack.length) {
      want = false;
      if (!calm.matches) pageIn(P, inRect); else rest();
    }
    want = false;
    if (backTo) {
      const it = backTo; backTo = null;
      if (P) { if (it.scroll) P.scrollTop = it.scroll; requestAnimationFrame(() => { P.scrollTop = it.scroll; }); }
      if (P && backIn) anim(P, [{ transform: "translateY(-6px) scale(.975)", transformOrigin: "50% 0" }, { transform: "none", transformOrigin: "50% 0" }], { duration: 130, easing: OUT });
      if (it.sheets && it.sheets.length) { const n = Math.min(depthOf(), it.sheets.length); for (let i = 0; i < n; i++) openSheet(it.sheets[i], null, true); }
    }
    backIn = false;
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
    el.style.clipPath = "none"; veil.style.clipPath = "none";
    el.innerHTML = `<header class="ax-sh-h">${spec.sym ? `<i class="ax-sh-sym" aria-hidden="true">${spec.sym}</i>` : ""}<h2>${esc(spec.title)}</h2>`
      + `<button type="button" class="ax-x" aria-label="Mbyll"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button></header><div class="ax-sh-g"></div>`;
    const under = sheets[lvl - 1];
    sheets.forEach((s) => s.el.classList.add("behind"));
    D.body.append(veil, el);
    const me = { el, veil, spec, hash: norm(location.hash), cr, anims: [], pushed: !!instant, top: null };
    sheets.push(me);
    veil.addEventListener("click", dismiss);
    el.querySelector(".ax-x").addEventListener("click", dismiss);
    const moving = !instant && !still();
    if (spec.items) fill(me, spec, instant, true); else center(me);
    if (under) { under.el.style.transform = UNDER; if (moving) anim(under.el, [{ transform: "none" }, { transform: UNDER }], { duration: 160, easing: OUT }); }
    if (moving) pour(me);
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
        const rr = x.getBoundingClientRect();
        if (single.matches) pending = { at: performance.now(), from: location.hash, to: null, snap: snap(), rect: { x: rr.left, y: rr.top, w: rr.width, h: rr.height }, sheets: sheets.map((q) => q.spec) };
        const was = norm(location.hash); closeAll(true); it.invoke();
        // nëse veprimi nuk ndërroi faqen, shtresat nuk mbeten në histori
        if (norm(location.hash) === was && depthOf()) history.replaceState(Object.assign({}, history.state, { axs: 0 }), "", location.href);
      });
      frag.append(x);
    });
    g.append(frag);
    if (!me.pushed) { me.pushed = true; history.pushState(Object.assign({}, history.state, { axs: sheets.indexOf(me) + 1 }), "", location.href); }
    const top0 = me.top; center(me);
    if (!instant && !still()) {
      if (!first && top0 != null && Math.abs(top0 - me.top) > 1) keep(me, anim(el, [{ translate: `0 ${(top0 - me.top).toFixed(1)}px` }, { translate: "0 0" }], { duration: 130, easing: OUT }));
      subsIn(me, first);
    }
    if (!first) focusFirst(me);
  }
  // nënkategoritë lindin nga karta njëra pas tjetrës (vetëm transform); te html.lite lëviz vetëm grupi si një
  function subsIn(me, first) {
    if (lite()) { if (!first) keep(me, anim(me.el.querySelector(".ax-sh-g"), [{ transform: "translateY(10px) scale(.97)" }, { transform: "none" }], { duration: 120, easing: OUT })); return; }
    const subs = [...me.el.querySelectorAll(".ax-sub")].slice(0, 16), c = me.cr;
    const rs = subs.map((x) => x.getBoundingClientRect());     // të gjitha leximet bashkë, pastaj vetëm animacione
    const sx = c ? c.left + c.width / 2 : innerWidth / 2, sy = c ? c.top + c.height / 2 : me.top + 40;
    subs.forEach((x, i) => {
      const r = rs[i]; if (r.top > innerHeight) return;
      const dx = (sx - r.left - r.width / 2) * .85, dy = (sy - r.top - r.height / 2) * .85;
      keep(me, anim(x, [{ transform: `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scale(.4)` }, { transform: "none" }], { duration: 150, delay: Math.min(24, i * 6), easing: POUR, fill: "backwards" }));
    });
  }
  // shtresa lind nga karta: velloja errësohet, sipërfaqja rritet nga pika e kartës
  function pour(me) {
    const el = me.el, c = me.cr, L = lite();
    me.veilA = keep(me, anim(me.veil, [{ opacity: 0 }, { opacity: 1 }], { duration: L ? 110 : 140, easing: "ease-out" }));
    if (L) { me.main = keep(me, anim(el, [{ transform: "translateY(16px) scale(.94)" }, { transform: "none" }], { duration: 140, easing: OUT })); return; }
    el.style.transformOrigin = c ? `${(c.left + c.width / 2 - 12).toFixed(0)}px ${(c.top + c.height / 2 - me.top).toFixed(0)}px` : "50% 30%";   // qendra e rrethit (srcBox)
    me.main = keep(me, anim(el, [{ transform: "scale(.9)" }, { transform: "none" }], { duration: 170, easing: OUT }));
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
    const prev = sheets[sheets.length - 1];
    if (prev) {
      prev.el.classList.remove("behind");
      const t = prev.el.style.transform; prev.el.style.transform = "";
      if (t && !instant && !still()) anim(prev.el, [{ transform: t }, { transform: "none" }], { duration: 140, easing: OUT });
    }
    const kill = () => { s.el.remove(); s.veil.remove(); };
    if (instant || still()) { kill(); return; }
    s.el.style.pointerEvents = "none"; s.veil.style.pointerEvents = "none";
    const outs = [];
    for (const a of s.anims) if (a.playState === "running") { a.playbackRate = -2; outs.push(a); }   // në mes të hapjes: kthehet nga aty ku është
    const L = lite(), ms = L ? 110 : 130;
    if (!s.main || s.main.playState !== "running") outs.push(anim(s.el, [{ transform: "none", opacity: 1 }, { transform: L ? "translateY(12px) scale(.96)" : "scale(.9)", opacity: 0 }], { duration: ms, easing: IN, fill: "forwards" }));
    if (!s.veilA || s.veilA.playState !== "running") outs.push(anim(s.veil, [{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: "linear", fill: "forwards" }));
    const t = setTimeout(kill, 320);
    Promise.all(outs.filter(Boolean).map((a) => a.finished.catch(() => {}))).then(() => { clearTimeout(t); kill(); });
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
      else if (stack.length && stack[stack.length - 1].sheets && stack[stack.length - 1].sheets.length) { e.preventDefault(); e.stopImmediatePropagation(); history.back(); }   // faqja u hap nga një shtresë nënkategorish: «Kthehu» kthen aty, me shtresat siç ishin (jo te faqja e vjetër)
      return;                                       // «Kthehu» nuk hap kurrë shtresë të re
    }
    const src = a.closest(".v8-bud, .door, .ax-sub, .list-item, .lj-card, .kn-card, .tile, li, article") || a, rr = srcBox(src);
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
