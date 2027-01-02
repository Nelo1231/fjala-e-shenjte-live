/* Fjala e Shenjtë — VEÇORITË E LEXIMIT
   1. Plani i leximit (#/plani): Ungjijtë, Veprat, Dhiata e Re, kapitull pas kapitulli, me përparim dhe kujtesë
   2. Vazhdo leximin (#/vazhdo): vendi ku e le çdo libër (Shkrimi, Sinaksari, Etërit…), me pozicionin e saktë
   3. Kërko në Shkrime (#/kerko): Psaltiri, Ungjilli, Apostulli, Profecitë dhe Sinaksari, njëherësh
   4. Shenjuesit (#/shenjuesit): shenjues me dosje, nga çdo faqe leximi
   5. Pamja e leximit («Aa» te çdo lexues): madhësia, rreshtat, shkronjat, letra
   Tekstet janë vetëm ato të aplikacionit (asgjë e shpikur). Gjithçka ruhet vetëm në telefon (fs.vc.*).
   Ura me app.js: window.FSVecoriHost; app.js thërret FSVecori.has / view / after. */
(() => {
  "use strict";
  const W = window, D = document;
  const H = () => W.FSVecoriHost || null;
  const $ = (s, r) => (r || D).querySelector(s);
  const $$ = (s, r) => [...(r || D).querySelectorAll(s)];
  const ic = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const at = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const E = (s) => { const h = H(); return h ? h.esc(String(s == null ? "" : s)) : at(s); };
  const fold = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const txt = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : "");
  // titulli pa shenjat e vogla brenda tij («SOT», numra, ikona)
  const ttl = (el) => { if (!el) return ""; const c = el.cloneNode(true); if (c.querySelector('[lang="sq"]')) c.querySelectorAll('[lang="el"]').forEach((x) => x.remove()); c.querySelectorAll('[class*="badge"], small, sup, svg, button').forEach((x) => x.remove()); return txt(c); };
  const norm = (h) => { h = String(h || "").replace(/^#?\/?/, "#/").split("?")[0]; return h === "#/kreu" ? "#/" : h.replace(/\/$/, "") || "#/"; };
  const get = (k, d) => H().store.get(k, d);
  const set = (k, v) => H().store.set(k, v);
  const pk = (k) => k + "." + ((H() && H().pid && H().pid()) || "p1");     // sipas profilit
  const haptic = (n) => { try { H().haptic(n || 8); } catch (e) { /* */ } };
  const toast = (m) => { try { H().toast(m); } catch (e) { /* */ } };
  const DAY = 864e5;
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const noon = (s) => new Date(s + "T12:00:00");
  const MUAJ = ["janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor"];
  const fmtD = (t) => { const d = new Date(t); return `${d.getDate()} ${MUAJ[d.getMonth()]}`; };

  // ikonat e reja (shenjuesi, «Aa»): futen një herë te sprite-i i faqes
  function sprite() {
    const defs = $("svg defs");
    if (!defs || $("#i-bookmark")) return;
    defs.insertAdjacentHTML("beforeend",
      `<symbol id="i-bookmark" viewBox="0 0 24 24"><path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></symbol>` +
      `<symbol id="i-bookmark-fill" viewBox="0 0 24 24"><path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" fill="currentColor" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></symbol>` +
      `<symbol id="i-type" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19 8.5 5h1L15 19M5 14.5h8"/><path d="M15.5 12.5c.6-1.1 1.6-1.6 2.8-1.6 1.7 0 2.7 1 2.7 2.7V19M21 15.6c-.8-.3-1.6-.4-2.4-.4-1.8 0-3 .8-3 2.1 0 1.1.9 1.9 2.2 1.9 1.4 0 2.5-.8 3.2-2"/></g></symbol>`);
  }

  /* =====================================================================
     1 · PLANI I LEXIMIT
     ===================================================================== */
  // kapitujt e Dhiatës së Re sipas teksteve të Kishës (Letrat e Joanit I–III janë një faqe: II dhe III Joanit dalin si pjesë më vete)
  const NT_CH = [["MAT", 28, "Mattheu"], ["MRK", 16, "Marku"], ["LUK", 24, "Lluka"], ["JHN", 21, "Joani"], ["ACT", 28, "Veprat"],
    ["ROM", 16, "Romanëve"], ["1CO", 16, "I Korinthianëve"], ["2CO", 13, "II Korinthianëve"], ["GAL", 6, "Galatianëve"], ["EPH", 6, "Efesianëve"],
    ["PHP", 4, "Filipianëve"], ["COL", 4, "Kolosianëve"], ["1TH", 5, "I Thesalonikasve"], ["2TH", 3, "II Thesalonikasve"], ["1TI", 6, "I Timotheut"],
    ["2TI", 4, "II Timotheut"], ["TIT", 3, "Titit"], ["PHM", 1, "Filimonit"], ["HEB", 13, "Hebrenjve"], ["JAS", 5, "Jakovit"], ["1PE", 5, "I Pjetrit"],
    ["2PE", 3, "II Pjetrit"], ["1JN", 5, "I Joanit"], ["2JN", 1, "II Joanit"], ["3JN", 1, "III Joanit"], ["JUD", 1, "Judës"], ["REV", 22, "Zbulesa"]];
  const units = (books) => NT_CH.filter(([b]) => books.includes(b)).flatMap(([b, n, l]) => Array.from({ length: n }, (_, i) => ({ b, c: i + 1, l, one: n === 1 })));
  const PLANS = [
    { id: "ungjijte", t: "Ungjijtë në 40 ditë", sub: "Mattheu · Marku · Lluka · Joani", days: 40, u: units(["MAT", "MRK", "LUK", "JHN"]) },
    { id: "veprat", t: "Veprat e Apostujve", sub: "Një kapitull në ditë", days: 28, u: units(["ACT"]) },
    { id: "dhiata", t: "Dhiata e Re", sub: "Një kapitull në ditë", days: 260, u: units(NT_CH.map((x) => x[0])) },
  ];
  const planOf = (id) => PLANS.find((p) => p.id === id);
  const uKey = (u) => u.b + "." + u.c;
  const uLbl = (u) => (u.one ? u.l : u.l + " " + u.c);
  const dayUnits = (P, i) => P.u.slice(Math.floor((i * P.u.length) / P.days), Math.floor(((i + 1) * P.u.length) / P.days));
  function dayLbl(us) {
    if (!us.length) return "";
    const parts = [];
    us.forEach((u) => { const l = parts[parts.length - 1]; if (l && l.l === u.l && !u.one) l.c2 = u.c; else parts.push({ l: u.l, c: u.c, one: u.one }); });
    return parts.map((p) => (p.one ? p.l : p.l + " " + p.c + (p.c2 ? "–" + p.c2 : ""))).join(" · ");
  }
  const plansGet = () => { const o = get(pk("vc.plans"), {}); return o && typeof o === "object" ? o : {}; };
  const plansSet = (o) => set(pk("vc.plans"), o);
  function planState(P, st) {
    const done = (st && st.done) || {};
    let cur = -1;
    for (let i = 0; i < P.days; i++) if (dayUnits(P, i).some((u) => !done[uKey(u)])) { cur = i; break; }
    const nDone = P.u.filter((u) => done[uKey(u)]).length;
    const cal = st ? Math.max(1, Math.floor((noon(iso(new Date())) - noon(st.start)) / DAY) + 1) : 1;
    return { done, cur, nDone, cal, end: cur < 0, next: P.u.find((u) => !done[uKey(u)]) || null };
  }
  const activePlans = () => { const o = plansGet(); return PLANS.filter((P) => o[P.id]); };
  function planSub() {
    const P = activePlans()[0];
    if (!P) return "Ungjijtë në 40 ditë · Dhiata e Re";
    const s = planState(P, plansGet()[P.id]);
    return s.end ? E(P.t) + " · ✓" : `${E(P.t)} · Dita ${s.cur + 1}/${P.days}`;
  }
  function openUnit(u) {
    const h = H(); if (!h) return;
    haptic(10);
    if (u.b === "2JN" || u.b === "3JN") {          // faqja «Letrat e Joanit I–III»: kalon te titulli i letrës
      const nt = h.nt().find((x) => x[0] === "1JN");
      if (!nt) return;
      want = { h: "#/lajm/kisha/" + nt[1], find: u.b === "2JN" ? "letra e dyte" : "letra e trete", t0: Date.now() };
      location.hash = want.h;
      return;
    }
    h.openScripture(u.b, u.c);
  }
  function markUnit(P, u, on) {
    const o = plansGet(), st = o[P.id]; if (!st) return;
    st.done = st.done || {};
    if (on) st.done[uKey(u)] = Date.now(); else delete st.done[uKey(u)];
    plansSet(o);
  }
  let planSel = {};      // dita e zgjedhur te çdo plan (vetëm për këtë faqe)
  function viewPlan() {
    const h = H(), [L, M] = h.panes();
    h.setNav("shpirti");
    const o = plansGet(), act = PLANS.filter((P) => o[P.id]), rest = PLANS.filter((P) => !o[P.id]);
    const rem = get("vc.plan.rem", { on: false, t: "20:00" });
    const C = 2 * Math.PI * 26;
    const card = (P) => {
      const st = o[P.id], s = planState(P, st), sel = planSel[P.id] != null ? planSel[P.id] : Math.max(0, s.cur);
      const us = dayUnits(P, sel), pct = Math.round((s.nDone / P.u.length) * 100);
      const behind = !s.end && s.cal > s.cur + 1 ? `<small class="vc-cal">Sipas kalendarit: dita ${Math.min(s.cal, P.days)}</small>` : "";
      return `<section class="vc-plan" data-plan="${P.id}">
        <div class="vc-plan-top">
          <div class="vc-ring" aria-label="${pct}%"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26"/><circle class="on" cx="30" cy="30" r="26" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - pct / 100)}"/></svg><b>${pct}<small>%</small></b></div>
          <div class="vc-plan-h"><p class="eyebrow">${E(P.t)}</p>
            <h2>${s.end ? "U përfundua ☦" : `Dita ${s.cur + 1} <small>nga ${P.days}</small>`}</h2>
            <p class="vc-plan-m">${s.nDone} nga ${P.u.length} kapituj</p>${behind}</div>
        </div>
        ${s.end ? `<button class="btn primary wide" data-pa="again">${ic("refresh")}<span>Fillo sërish</span></button>`
          : `<button class="btn primary wide vc-go" data-pa="go">${ic("book")}<span>Vazhdo · ${E(uLbl(s.next))}</span></button>`}
        <div class="vc-day">
          <p class="vc-day-h"><b>Dita ${sel + 1}</b><span>${E(dayLbl(us))}</span></p>
          <ul class="vc-units">${us.map((u) => { const d = !!s.done[uKey(u)]; return `<li class="${d ? "ok" : ""}">
            <button class="vc-chk" data-pa="chk" data-u="${uKey(u)}" aria-pressed="${d}" aria-label="${d ? "Lexuar" : "Shëno si të lexuar"}">${ic("check")}</button>
            <button class="vc-u" data-pa="open" data-u="${uKey(u)}"><span>${E(uLbl(u))}</span><i>›</i></button></li>`; }).join("")}</ul>
        </div>
        <details class="vc-days"><summary><span>Të gjitha ditët</span><small>${P.days}</small></summary>
          <div class="vc-grid">${Array.from({ length: P.days }, (_, i) => { const du = dayUnits(P, i), ok = du.every((u) => s.done[uKey(u)]), part = !ok && du.some((u) => s.done[uKey(u)]);
            return `<button data-pa="day" data-d="${i}" class="${ok ? "ok" : part ? "part" : ""}${i === sel ? " sel" : ""}${i === s.cur ? " cur" : ""}" aria-label="Dita ${i + 1}">${i + 1}</button>`; }).join("")}</div>
        </details>
        <button class="vc-stop" data-pa="stop">Ndalo planin</button>
      </section>`;
    };
    L.innerHTML = `<header class="page-head"><a class="back-btn" href="#/shpirti" aria-label="Kthehu">${ic("back")}</a><h1>Plani i leximit</h1></header>
      <div class="vc-page vc-plans">
        ${act.map(card).join("")}
        ${act.length && h.android() ? `<section class="vc-rem"><label class="vc-sw"><input type="checkbox" id="vcRemOn"${rem.on ? " checked" : ""}><i></i><span>${ic("bell")}Kujtesa e përditshme</span></label>
          <input type="time" id="vcRemT" value="${at(rem.t)}"${rem.on ? "" : " disabled"} aria-label="Ora e kujtesës"></section>` : ""}
        ${rest.length ? `<h2 class="hub-h">${act.length ? "Plane të tjera" : "Zgjidh një plan"}</h2>
        <div class="vc-pick">${rest.map((P) => `<article class="vc-pcard" data-plan="${P.id}"><span class="vc-pc-n"><b>${P.days}</b><small>ditë</small></span>
          <span class="vc-pc-b"><b>${E(P.t)}</b><small>${E(P.sub)} · ${P.u.length} kapituj</small></span>
          <button class="btn primary" data-pa="start">Fillo</button></article>`).join("")}</div>` : ""}
        <p class="vc-src">${ic("globe")}<span>Teksti: Kisha Orthodhokse Autoqefale e Shqipërisë</span></p>
      </div>`;
    h.enter(L); M.innerHTML = h.emptyMain(); h.setMode("list");
    L.onclick = (e) => {
      const b = e.target.closest("[data-pa]"); if (!b) return;
      const P = planOf(b.closest("[data-plan]")?.dataset.plan); if (!P) return;
      const a = b.dataset.pa, st = plansGet()[P.id], s = planState(P, st);
      const uOf = (k) => P.u.find((u) => uKey(u) === k);
      if (a === "start" || a === "again") {
        const oo = plansGet(); oo[P.id] = { start: iso(new Date()), done: {} }; plansSet(oo); planSel[P.id] = null;
        haptic(14); toast(a === "start" ? "Plani nisi · Zoti të bekoftë!" : "Plani nisi sërish"); viewPlan(); sched(); return;
      }
      if (a === "go" && s.next) { markUnit(P, s.next, true); openUnit(s.next); return; }
      if (a === "open") { const u = uOf(b.dataset.u); if (u) { markUnit(P, u, true); openUnit(u); } return; }
      if (a === "chk") { const u = uOf(b.dataset.u); if (!u) return; markUnit(P, u, !s.done[uKey(u)]); haptic(8);
        const s2 = planState(P, plansGet()[P.id]); if (s2.cur !== s.cur && planSel[P.id] == null && s.cur >= 0) toast(s2.end ? "Plani u përfundua ☦" : `Dita ${s.cur + 1} u lexua ✓`);
        keepY(viewPlan); return; }
      if (a === "day") { planSel[P.id] = +b.dataset.d; haptic(6); keepY(viewPlan); return; }
      if (a === "stop") {
        if (!b.classList.contains("arm")) { b.classList.add("arm"); b.textContent = "Prek sërish për ta ndalur"; setTimeout(() => { if (b.isConnected) { b.classList.remove("arm"); b.textContent = "Ndalo planin"; } }, 3500); return; }
        const oo = plansGet(); delete oo[P.id]; plansSet(oo); delete planSel[P.id]; toast("Plani u ndal"); viewPlan(); sched();
      }
    };
    const ro = $("#vcRemOn", L), rt = $("#vcRemT", L);
    if (ro) ro.addEventListener("change", () => { const r = { on: ro.checked, t: rt.value || "20:00" }; set("vc.plan.rem", r); rt.disabled = !r.on; haptic(8); toast(r.on ? "Kujtesa çdo ditë në " + r.t : "Kujtesa u hoq"); sched(); });
    if (rt) rt.addEventListener("change", () => { const r = { on: ro.checked, t: rt.value || "20:00" }; set("vc.plan.rem", r); sched(); });
  }
  const keepY = (fn) => { const L = H().panes()[0], y = L.scrollTop; fn(); L.scrollTop = y; requestAnimationFrame(() => (L.scrollTop = y)); };
  const sched = () => { try { H().schedule(); } catch (e) { /* */ } };
  // kujtesat e Androidit (app.js i bashkon me njoftimet e tjera): 14 ditët e ardhshme, në orën e zgjedhur
  function reminders() {
    const h = H(), r = get("vc.plan.rem", { on: false, t: "20:00" });
    if (!h || !r.on || !h.notifOn("plani")) return [];
    const P = activePlans()[0]; if (!P) return [];
    const s = planState(P, plansGet()[P.id]); if (s.end) return [];
    const [hh, mi] = String(r.t || "20:00").split(":").map(Number), out = [];
    for (let k = 0; k < 14; k++) {
      const d = new Date(); d.setDate(d.getDate() + k); d.setHours(hh || 0, mi || 0, 0, 0);
      const di = s.cur + k; if (di >= P.days) break;
      if (d > Date.now()) out.push({ id: 3600 + k, at: d.getTime(), route: "/plani", title: "📖 Plani i leximit · Dita " + (di + 1), text: dayLbl(dayUnits(P, di)) });
    }
    return out;
  }

  /* =====================================================================
     2 · VAZHDO LEXIMIN — vendi i fundit në çdo libër
     ===================================================================== */
  // faqet që nuk janë libra (lajme, gazeta, kalendarë, shërbesa e ditës): nuk mbahen te «Vazhdo»
  const NOT_BOOK = new Set(["postim", "seksion", "gazeta", "gazetat", "mitropolite", "kishat", "vatikani", "kinema", "harta", "sherbesa-dites", "tipikoja", "tipikoja-ditet",
    "kalendari", "arkiv", "lajme", "ikona", "programi", "transmetime", "shkolla", "kuiz", "dita", "numerimi", "urime", "ylli", "betlehem", "udhet", "kanuni", "kathizma", "edjela", "imazhet"]);
  const ntOf = (id) => (H() ? H().nt() : []).find((x) => String(x[1]) === String(id));
  const histGet = () => { const l = get(pk("vc.hist"), []); return Array.isArray(l) ? l.filter((x) => x && x.h && x.t) : []; };
  function readerOn() {
    const h = H(); if (!h) return null;
    const app = $(".app"), M = h.panes()[1];
    if (!app || app.dataset.mode !== "read" || app.dataset.view === "feed" || !M) return null;
    return $(":scope > .page-head", M) && $("article.reader, article.article, .art-body, .mj-reader, .reader", M) ? M : null;
  }
  // titulli dhe lloji i faqes së leximit (nga vetë faqja, pa shpikur asgjë)
  function info(M) {
    const h = norm(location.hash), seg = h.slice(2).split("/");
    const L = H().panes()[0];
    const listT = txt($(":scope > .page-head h1, :scope > .page-head h2", L));
    const headT = txt($(":scope > .page-head h1, :scope > .page-head h2", M));
    let t = ttl($(".reading-title, .art-title", M));
    if (!t) { const x = $$("h1, h2, h3", M).find((n) => !n.closest(".page-head") && txt(n)); t = ttl(x); }
    let k = listT && listT !== t ? listT : headT, key = seg[0];
    if (seg[0] === "lajm") {
      const nt = seg[1] === "kisha" && ntOf(seg[2]);
      if (nt) { k = "Dhiata e Re"; t = nt[2]; key = "nt" + seg[2]; } else key = "lajm" + seg[2];
    }
    if (seg[0] === "psaltiri") k = "Psaltiri";
    if (seg[0] === "sinaksari") { k = "Sinaksari"; key = "sinaksari"; }
    if (!t) t = headT || listT;
    if (k === t) k = "";
    const book = !NOT_BOOK.has(seg[0]) && !/^(autori|au-)/.test(seg[0]) && (seg[0] !== "lajm" || key.startsWith("nt"));
    return { h, key, k: k.slice(0, 80), t: t.slice(0, 120), book };
  }
  // pjesa ku ndodhet lexuesi (kapitulli, qindëshja…): titulli i fundit mbi sipërfaqen e ekranit
  function section(M) {
    const top = M.getBoundingClientRect().top + 90;
    let best = null;
    for (const n of $$('[id^="ch-"], .pat-sec, .sx-h, .blk-h', M)) { if (n.closest(".page-head")) continue; const r = n.getBoundingClientRect(); if (r.top <= top) best = n; else break; }
    return best ? txt(best).slice(0, 60) : "";
  }
  let live = null, saveT = 0;
  function track() {
    const M = readerOn(); if (!M) { live = null; return; }
    const i = info(M); if (!i.book) { live = null; return; }
    live = Object.assign(i, { y: M.scrollTop, p: 0, s: "", at: Date.now() });
    save();
  }
  // pozicioni mbahet në çdo lëvizje; shkruhet me vonesë dhe kur largohesh nga faqja
  function pos(full, was) {
    const M = readerOn(); if (!live || !M || (was || norm(location.hash)) !== live.h) return false;
    const max = Math.max(1, M.scrollHeight - M.clientHeight);
    live.y = Math.round(M.scrollTop); live.p = Math.min(100, Math.round((M.scrollTop / max) * 100));
    if (full) live.s = section(M);
    return true;
  }
  function save() {
    if (!live || !pos(true)) return;
    live.at = Date.now();
    const l = histGet().filter((x) => x.key !== live.key);
    l.unshift(Object.assign({}, live));
    set(pk("vc.hist"), l.slice(0, 24));
  }
  // shkruan faqen e vjetër te lista dhe e mbyll gjurmimin e saj
  function flush() {
    if (!live) return;
    const l = histGet().filter((x) => x.key !== live.key);
    l.unshift(Object.assign({}, live, { at: Date.now() }));
    set(pk("vc.hist"), l.slice(0, 24));
    live = null;
  }
  let want = null;   // {h, y} ose {h, q} ose {h, find}: kryhet pasi hapet faqja
  function resume(i) {
    const e = histGet()[i] || bmGet().items.find((x) => x.id === i);
    if (!e) return;
    haptic(10);
    want = { h: e.h, y: e.y || 0, t0: Date.now() };
    if (norm(location.hash) === e.h) arrive(); else location.hash = e.h;
  }
  function arrive() {
    if (want && Date.now() - (want.t0 || 0) > 12000) want = null;
    if (!want || norm(location.hash) !== want.h) return;
    const w = want; want = null;
    const M = H().panes()[1];
    if (w.y != null) {
      const go = () => { if (norm(location.hash) === w.h && M.scrollHeight > w.y) M.scrollTop = w.y; };
      [260, 700, 1500].forEach((t) => setTimeout(go, t));
    }
    if (w.q) setTimeout(() => mark(M, w.q), 450);
    if (w.find) setTimeout(() => {
      const n = $$("h1, h2, h3, h4, p, strong, b", M).find((x) => fold(txt(x)).startsWith(w.find));
      if (n) n.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 900);
  }
  function lexoHtml() {
    const hs = histGet(), e = hs[0], P = activePlans()[0], s = P && planState(P, plansGet()[P.id]), nb = bmGet().items.length;
    return `<section class="vc-lexo">
      ${e ? `<button type="button" class="vc-cont" data-vc-resume="0">
        <i class="vc-cont-ic">${ic("book")}</i>
        <span class="vc-cont-b"><small>Vazhdo leximin</small><b>${E(String(e.t || "").replace(/^[\u0370-\u03ff\u1f00-\u1fff][\u0300-\u03ff\u1f00-\u1fff\s\d·.,]*(?=[A-ZÇË])/, ""))}</b><em>${E([e.k, e.s].filter(Boolean).join(" · "))}</em>
        <span class="vc-bar" aria-hidden="true"><i style="width:${Math.max(3, e.p || 0)}%"></i></span></span><i class="vc-chev">›</i></button>` : ""}
      <nav class="vc-quick" aria-label="Leximi im">
        <a href="#/plani">${ic("calendar")}<span>${P ? (s.end ? "Plani ✓" : `Plani ${s.cur + 1}/${P.days}`) : "Plani"}</span></a>
        <a href="#/shenjuesit">${ic("bookmark")}<span>Shenjuesit${nb ? ` <small>${nb}</small>` : ""}</span></a>
        ${hs.length > 1 ? `<a href="#/vazhdo">${ic("clock")}<span>Leximet</span></a>` : ""}
      </nav></section>`;
  }
  const ago = (t) => { const d = Math.round((noon(iso(new Date())) - noon(iso(new Date(t)))) / DAY); return d <= 0 ? "Sot" : d === 1 ? "Dje" : fmtD(t); };
  function viewHist() {
    const h = H(), [L, M] = h.panes(), hs = histGet();
    L.innerHTML = `<header class="page-head"><a class="back-btn" href="#/lexo" aria-label="Kthehu">${ic("back")}</a><h1>Vazhdo leximin</h1></header>
      <div class="vc-page">${hs.length ? `<ul class="vc-rows">${hs.map((e, i) => `<li><button class="vc-row" data-vc-resume="${i}">
          <span class="vc-row-b"><small>${E(e.k || "Leximi")} · ${ago(e.at)}</small><b>${E(e.t)}</b>${e.s ? `<em>${E(e.s)}</em>` : ""}
          <span class="vc-bar" aria-hidden="true"><i style="width:${Math.max(3, e.p || 0)}%"></i></span></span><i class="vc-chev">›</i></button>
          <button class="vc-x" data-hx="${i}" aria-label="Hiq">${ic("close")}</button></li>`).join("")}</ul>
        <button class="vc-stop" id="vcHistClr">Pastro listën</button>`
        : `<div class="empty">${ic("book")}<h3>Ende asnjë lexim</h3><p>Hap një libër te Lexo.</p></div>`}</div>`;
    h.enter(L); M.innerHTML = h.emptyMain(); h.setMode("list");
    L.onclick = (e) => {
      const x = e.target.closest("[data-hx]");
      if (x) { const l = histGet(); l.splice(+x.dataset.hx, 1); set(pk("vc.hist"), l); haptic(6); keepY(viewHist); return; }
      const c = e.target.closest("#vcHistClr");
      if (c) { if (!c.classList.contains("arm")) { c.classList.add("arm"); c.textContent = "Prek sërish për ta pastruar"; return; } set(pk("vc.hist"), []); viewHist(); }
    };
  }

  /* =====================================================================
     3 · KËRKO NË SHKRIME — Psaltiri, Ungjilli, Apostulli, Profecitë, Sinaksari
     ===================================================================== */
  const SRC = [["ps", "Psaltiri"], ["ug", "Ungjilli"], ["ap", "Apostulli"], ["pr", "Profecitë"], ["sx", "Sinaksari"]];
  const IDX = {}, IDXP = {};
  const flat = (it) => (Array.isArray(it.v) ? it.v.map((x) => String(x)) : []).concat((it.blocks || []).filter((b) => b && typeof b.x === "string" && b.t !== "ref" && b.t !== "h").map((b) => b.x));
  function idx(src) {
    if (IDX[src]) return Promise.resolve(IDX[src]);
    if (IDXP[src]) return IDXP[src];
    const h = H(), out = [];
    const add = (r, ref, x) => { x = String(x || "").trim(); if (x.length > 2) out.push({ r, ref, x, f: fold(x) }); };
    const book = (key) => h.load(key).then((bk) => { ((bk && bk.sections) || []).forEach((s, a) => (s.items || []).forEach((it, b) => {
      const ref = [it.title, it.ref].filter(Boolean).join(" · ");
      flat(it).forEach((x) => add(`#/${key}/${a}/${b}`, ref, x));
    })); });
    let p;
    if (src === "ps") p = h.load("psaltiri").then((ps) => ((ps && ps.psalms) || []).forEach((q) => (q.v || []).forEach((x) => add("#/psaltiri/" + q.n, "Psalmi " + q.n, x))));
    else if (src === "ug") p = book("ungjilli");
    else if (src === "ap") p = book("apostulli");
    else if (src === "pr") p = book("profecite");
    else p = Promise.all(Array.from({ length: 12 }, (_, m) => h.load("sinaksari_" + String(m + 1).padStart(2, "0")).then((mo) => {
      ((mo && mo.days) || []).forEach((d) => { let life = "";
        (d.blocks || []).forEach((b) => { if (!b || typeof b.x !== "string") return; if (b.t === "h") { life = b.x; return; } if (b.t === "intro") return;
          add(`#/sinaksari/${m + 1}/${d.d}`, `${d.d} ${MUAJ[m]}${life ? " · " + life : ""}`, b.x); }); });
    })));
    IDXP[src] = p.then(() => (IDX[src] = out)).catch(() => (IDX[src] = out));
    return IDXP[src];
  }
  // shkronjat shqipe: «e» gjen edhe «ë», «c» edhe «ç»
  const ALT = { e: "[eëéèê]", c: "[cç]", a: "[aáàâ]", i: "[iíìî]", o: "[oóòô]", u: "[uúùû]" };
  const wordsOf = (q) => fold(q).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 2);
  // fjala përputhet në fillim të fjalës (bari → bariu), jo në mes të saj
  const reEsc = (c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const START = "(?<![\\p{L}\\p{N}])";
  const wordRx = (w) => new RegExp(START + reEsc(w), "u");
  const rxOf = (ws) => (ws.length ? new RegExp(START + "(" + ws.map((w) => [...w].map((c) => ALT[c] || reEsc(c)).join("")).join("|") + ")", "giu") : null);
  function snippet(x, f, ws) {
    const m0 = wordRx(ws[0]).exec(f), pos = m0 ? m0.index : Math.max(0, f.indexOf(ws[0]));
    let a = Math.max(0, pos - 70), b = Math.min(x.length, pos + 170);
    if (a > 0) { const sp = x.indexOf(" ", a); a = sp > 0 && sp < pos ? sp + 1 : a; }
    if (b < x.length) { const sp = x.lastIndexOf(" ", b); b = sp > pos ? sp : b; }
    const s = x.slice(a, b), rx = rxOf(ws);
    const html = s.split(rx).map((part, i) => (i % 2 ? `<mark>${E(part)}</mark>` : E(part))).join("");
    return (a > 0 ? "… " : "") + html + (b < x.length ? " …" : "");
  }
  let sState = { q: "", f: "all", n: 60 };
  function viewSearch(q0) {
    const h = H(), [L, M] = h.panes();
    h.setNav("lexo");
    if (q0 != null) sState.q = q0;
    sState.draw = null;
    L.innerHTML = `<header class="page-head"><a class="back-btn" href="#/lexo" aria-label="Kthehu">${ic("back")}</a><h1>Kërko në Shkrime</h1></header>
      <div class="vc-page vc-search">
        <form class="search vc-sbox" role="search" onsubmit="return false">${ic("search")}<input id="vcQ" data-pfown="1" type="search" placeholder="Fjalë nga Shkrimi ose nga jeta e një shenjtori…" value="${at(sState.q)}" autocomplete="off" enterkeyhint="search" aria-label="Kërko në Shkrime"></form>
        <div class="vc-chips" role="tablist">${[["all", "Të gjitha"]].concat(SRC).map(([k, l]) => `<button type="button" class="vc-chip" data-sf="${k}" aria-pressed="${sState.f === k}">${E(l)}<small></small></button>`).join("")}</div>
        <p class="vc-st" id="vcSt" aria-live="polite"></p>
        <div id="vcRes"></div>
      </div>`;
    h.enter(L); M.innerHTML = h.emptyMain(); h.setMode("list");
    const inp = $("#vcQ", L);
    let tm = 0, run = 0;
    const go = async () => {
      const me = ++run, q = inp.value.trim(), ws = wordsOf(q);
      sState.q = q;
      const st = $("#vcSt", L), res = $("#vcRes", L);
      if (q.length < 3 || !ws.length) { sState.draw = null; st.textContent = ""; res.innerHTML = `<div class="vc-hint">${SRC.map(([, l]) => `<span>${E(l)}</span>`).join("")}</div>`; $$(".vc-chip small", L).forEach((s) => (s.textContent = "")); return; }
      st.textContent = "Po kërkohet…";
      const hits = {}, cnt = {};
      for (const [k] of SRC) {
        const list = await idx(k); if (me !== run) return;
        const m = []; let n = 0;
        const wr = ws.map(wordRx);
        for (const e of list) if (ws.every((w, j) => e.f.includes(w) && wr[j].test(e.f))) { n++; if (m.length < 400) m.push(e); }
        hits[k] = m; cnt[k] = n;
        const chip = $(`.vc-chip[data-sf="${k}"] small`, L); if (chip) chip.textContent = n ? (n > 999 ? "999+" : n) : "";
        draw();
      }
      function draw() {
        if (me !== run) return;
        const keys = sState.f === "all" ? SRC.map((x) => x[0]) : [sState.f];
        const all = keys.flatMap((k) => (hits[k] || []).map((e) => [k, e]));
        const tot = keys.reduce((a, k) => a + (cnt[k] || 0), 0);
        const ready = SRC.every(([k]) => hits[k]);
        $$(".vc-chip small", L)[0].textContent = ready ? (Object.values(cnt).reduce((a, b) => a + b, 0) || "") : "";
        st.textContent = !ready && !tot ? "Po kërkohet…" : tot ? `${tot > 999 ? "999+" : tot} vende` : "Asnjë përputhje";
        res.innerHTML = all.slice(0, sState.n).map(([k, e]) => `<a class="vc-hit" href="${e.r}" data-q="${at(q)}">
          <small>${E(SRC.find((x) => x[0] === k)[1])} · ${E(e.ref.slice(0, 90))}</small><p>${snippet(e.x, e.f, ws)}</p></a>`).join("")
          + (all.length > sState.n ? `<button class="btn wide vc-more" type="button">Shfaq më shumë</button>` : "");
      }
      sState.draw = draw;
    };
    inp.addEventListener("input", () => { clearTimeout(tm); sState.n = 60; tm = setTimeout(go, 280); });
    L.onclick = (e) => {
      const c = e.target.closest("[data-sf]");
      if (c) { sState.f = c.dataset.sf; sState.n = 60; $$("[data-sf]", L).forEach((b) => b.setAttribute("aria-pressed", String(b === c))); haptic(6); if (sState.draw) sState.draw(); else go(); return; }
      if (e.target.closest(".vc-more")) { sState.n += 60; sState.draw && sState.draw(); return; }
      const a = e.target.closest(".vc-hit");
      if (a) { want = { h: norm(a.getAttribute("href")), q: a.dataset.q, t0: Date.now() }; haptic(8); }
    };
    go();
    if (!sState.q) setTimeout(() => inp.focus({ preventScroll: true }), 350);
  }
  // fjalët e kërkuara ndriçohen te faqja që hapet
  function mark(M, q) {
    const rx = rxOf(wordsOf(q)); if (!rx) return;
    const root = $("article.reader, article.article, .art-body", M) || M;
    const w = D.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest(".page-head, script, style, mark, button") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    const nodes = []; let n; while ((n = w.nextNode())) { rx.lastIndex = 0; if (rx.test(n.nodeValue)) nodes.push(n); if (nodes.length > 60) break; }
    let first = null;
    nodes.forEach((t) => {
      const parts = t.nodeValue.split(rx); if (parts.length < 2) return;
      const fr = D.createDocumentFragment();
      parts.forEach((p, i) => { if (!p) return; if (i % 2) { const m = D.createElement("mark"); m.className = "vc-mark"; m.textContent = p; fr.append(m); first = first || m; } else fr.append(p); });
      t.replaceWith(fr);
    });
    if (first) first.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* =====================================================================
     4 · SHENJUESIT ME DOSJE
     ===================================================================== */
  function bmGet() {
    const o = get(pk("vc.bm"), {});
    return { folders: Array.isArray(o.folders) ? o.folders.filter((f) => f && f.id) : [], items: Array.isArray(o.items) ? o.items.filter((x) => x && x.h) : [], last: o.last || "" };
  }
  const bmSet = (o) => set(pk("vc.bm"), o);
  const bmOf = (h) => bmGet().items.find((x) => x.h === h);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  function sheet(html, onClick) {
    $(".vc-sheet")?.remove();
    const el = D.createElement("div");
    el.className = "vc-sheet"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
    el.innerHTML = `<div class="vc-sheet-card"><i class="vc-grip" aria-hidden="true"></i>${html}</div>`;
    const close = () => { if (!el.isConnected) return; el.classList.add("out"); setTimeout(() => el.remove(), 180); removeEventListener("hashchange", close); D.removeEventListener("keydown", esc); };
    const esc = (e) => { if (e.key === "Escape") close(); };
    el.addEventListener("click", (e) => { if (e.target === el) return close(); onClick(e, close, el); });
    addEventListener("hashchange", close); D.addEventListener("keydown", esc);
    D.body.append(el);
    return el;
  }
  const folderChips = (o, cur) => `<div class="vc-chips vc-fchips">${[{ id: "", n: "Pa dosje" }].concat(o.folders).map((f) => `<button type="button" class="vc-chip" data-bf="${at(f.id)}" aria-pressed="${(cur || "") === f.id}">${E(f.n)}</button>`).join("")}
    <button type="button" class="vc-chip vc-add" data-bf-new>${ic("plus")}<span>Dosje e re</span></button></div>`;
  function newFolder(el, after) {
    const row = $(".vc-newf", el); if (row) { row.querySelector("input").focus(); return; }
    $(".vc-fchips", el).insertAdjacentHTML("afterend", `<form class="vc-newf"><input type="text" maxlength="40" placeholder="Emri i dosjes" aria-label="Emri i dosjes" required><button class="btn primary" type="submit">${ic("check")}</button></form>`);
    const f = $(".vc-newf", el), inp = f.querySelector("input");
    inp.focus();
    f.addEventListener("submit", (e) => { e.preventDefault(); const n = inp.value.trim().replace(/\s+/g, " "); if (!n) return; const o = bmGet(); const id = uid(); o.folders.push({ id, n }); bmSet(o); after(id); });
  }
  // butoni 🔖 te lexuesi: ruan menjëherë (te dosja e fundit) dhe hap fletën: dosja, vendi i ri, heqja
  function bmTap() {
    const M = readerOn(); if (!M) return;
    const i = info(M), o = bmGet();
    let it = o.items.find((x) => x.h === i.h), fresh = false;
    const max = Math.max(1, M.scrollHeight - M.clientHeight);
    if (!it) {
      it = { id: uid(), h: i.h, k: i.k, t: i.t, s: section(M), y: Math.round(M.scrollTop), p: Math.round((M.scrollTop / max) * 100), f: o.folders.some((f) => f.id === o.last) ? o.last : "", at: Date.now() };
      o.items.unshift(it); bmSet(o); fresh = true; haptic([12, 30, 12]);
    }
    deco();
    const paint = (el) => { const oo = bmGet(), cur = oo.items.find((x) => x.id === it.id); if (!cur) return; $(".vc-fchips", el).outerHTML = folderChips(oo, cur.f); };
    const el = sheet(`<p class="vc-sh-k">${ic("bookmark-fill")}<span>${fresh ? "U ruajt te Shenjuesit" : "Ky lexim është te Shenjuesit"}</span></p>
      <p class="vc-sh-t">${E(it.t)}</p>${it.s || it.k ? `<p class="vc-sh-s">${E([it.k, it.s].filter(Boolean).join(" · "))}</p>` : ""}
      <p class="vc-sh-h">Dosja</p>${folderChips(o, it.f)}
      <div class="vc-sh-acts">${fresh ? "" : `<button class="btn" data-bm="here">${ic("refresh")}<span>Ruaj vendin e ri</span></button>`}
        <button class="btn" data-bm="del">${ic("close")}<span>Hiq</span></button>
        <a class="btn" href="#/shenjuesit">${ic("list")}<span>Të gjithë</span></a></div>`, (e, close, el) => {
      const f = e.target.closest("[data-bf]");
      const setF = (id) => { const oo = bmGet(), x = oo.items.find((y) => y.id === it.id); if (!x) return; x.f = id; oo.last = id; bmSet(oo); haptic(6); paint(el); $(".vc-newf", el)?.remove(); };
      if (f) return setF(f.dataset.bf);
      if (e.target.closest("[data-bf-new]")) return newFolder(el, setF);
      const b = e.target.closest("[data-bm]"); if (!b) return;
      const oo = bmGet(), x = oo.items.find((y) => y.id === it.id);
      if (b.dataset.bm === "del") { oo.items = oo.items.filter((y) => y.id !== it.id); bmSet(oo); toast("Shenjuesi u hoq"); close(); deco(); }
      else if (x) { x.y = Math.round(M.scrollTop); x.p = Math.round((M.scrollTop / max) * 100); x.s = section(M); x.at = Date.now(); bmSet(oo); toast("Vendi u ruajt"); close(); }
    });
  }
  let bmFold = "*";
  function viewBm() {
    const h = H(), [L, M] = h.panes();
    h.setNav("pelqyerat");
    const o = bmGet();
    if (bmFold !== "*" && bmFold !== "" && !o.folders.some((f) => f.id === bmFold)) bmFold = "*";
    const shown = o.items.filter((x) => bmFold === "*" || (x.f || "") === bmFold);
    const cnt = (id) => o.items.filter((x) => (x.f || "") === id).length;
    const fo = o.folders.find((f) => f.id === bmFold);
    L.innerHTML = `<header class="page-head"><a class="back-btn" href="#/pelqyerat" aria-label="Kthehu">${ic("back")}</a><h1>Shenjuesit</h1>
        <button class="icon-btn" id="vcBmNew" aria-label="Dosje e re">${ic("plus")}</button></header>
      <div class="vc-page vc-bm">
        <div class="vc-chips">${[{ id: "*", n: "Të gjithë", c: o.items.length }].concat(o.folders.map((f) => ({ id: f.id, n: f.n, c: cnt(f.id) }))).concat(cnt("") && o.folders.length ? [{ id: "", n: "Pa dosje", c: cnt("") }] : [])
          .map((f) => `<button type="button" class="vc-chip" data-fold="${at(f.id)}" aria-pressed="${bmFold === f.id}">${f.id && f.id !== "*" ? ic("list") : ""}${E(f.n)}<small>${f.c || ""}</small></button>`).join("")}</div>
        ${fo ? `<div class="vc-facts"><button class="vc-stop" data-fa="ren">${ic("pen")}Riemërto</button><button class="vc-stop" data-fa="del">${ic("close")}Fshi dosjen</button></div>` : ""}
        ${shown.length ? `<ul class="vc-rows">${shown.map((x) => `<li><button class="vc-row" data-vc-resume="${at(x.id)}">
            <i class="vc-row-ic">${ic("bookmark-fill")}</i>
            <span class="vc-row-b"><small>${E(x.k || "Leximi")} · ${fmtD(x.at)}${bmFold === "*" && x.f ? " · " + E((o.folders.find((f) => f.id === x.f) || {}).n || "") : ""}</small><b>${E(x.t)}</b>${x.s ? `<em>${E(x.s)}</em>` : ""}</span><i class="vc-chev">›</i></button>
            <button class="vc-x" data-bmm="${at(x.id)}" aria-label="Më shumë">${ic("dots")}</button></li>`).join("")}</ul>`
          : `<div class="empty">${ic("bookmark")}<h3>${o.items.length ? "Dosja është bosh" : "Ende asnjë shenjues"}</h3><p>${o.items.length ? "" : `Prek ${ic("bookmark")} sipër çdo leximi.`}</p></div>`}
      </div>`;
    h.enter(L); M.innerHTML = h.emptyMain(); h.setMode("list");
    L.onclick = (e) => {
      const f = e.target.closest("[data-fold]");
      if (f) { bmFold = f.dataset.fold; haptic(6); keepY(viewBm); return; }
      if (e.target.closest("#vcBmNew")) { askName("Dosje e re", "", (n) => { const oo = bmGet(); const id = uid(); oo.folders.push({ id, n }); bmSet(oo); bmFold = id; viewBm(); }); return; }
      const fa = e.target.closest("[data-fa]");
      if (fa && fo) {
        if (fa.dataset.fa === "ren") askName("Riemërto dosjen", fo.n, (n) => { const oo = bmGet(), x = oo.folders.find((y) => y.id === fo.id); if (x) x.n = n; bmSet(oo); viewBm(); });
        else {
          if (!fa.classList.contains("arm")) { fa.classList.add("arm"); fa.lastChild.textContent = "Prek sërish"; return; }
          const oo = bmGet(); oo.folders = oo.folders.filter((y) => y.id !== fo.id); oo.items.forEach((x) => { if (x.f === fo.id) x.f = ""; }); if (oo.last === fo.id) oo.last = ""; bmSet(oo); bmFold = "*"; toast("Dosja u fshi · shenjuesit mbetën"); viewBm();
        }
        return;
      }
      const m = e.target.closest("[data-bmm]");
      if (m) itemSheet(m.dataset.bmm);
    };
  }
  function itemSheet(id) {
    const o = bmGet(), it = o.items.find((x) => x.id === id); if (!it) return;
    const paint = (el) => { const oo = bmGet(), cur = oo.items.find((x) => x.id === id); if (cur) $(".vc-fchips", el).outerHTML = folderChips(oo, cur.f); };
    sheet(`<p class="vc-sh-t">${E(it.t)}</p>${it.k || it.s ? `<p class="vc-sh-s">${E([it.k, it.s].filter(Boolean).join(" · "))}</p>` : ""}
      <p class="vc-sh-h">Zhvendos te</p>${folderChips(o, it.f)}
      <div class="vc-sh-acts"><button class="btn primary" data-bm="open">${ic("book")}<span>Hape</span></button><button class="btn" data-bm="del">${ic("close")}<span>Hiq</span></button></div>`, (e, close, el) => {
      const setF = (fid) => { const oo = bmGet(), x = oo.items.find((y) => y.id === id); if (!x) return; x.f = fid; oo.last = fid; bmSet(oo); haptic(6); paint(el); $(".vc-newf", el)?.remove(); if (location.hash.startsWith("#/shenjuesit")) keepY(viewBm); };
      const f = e.target.closest("[data-bf]"); if (f) return setF(f.dataset.bf);
      if (e.target.closest("[data-bf-new]")) return newFolder(el, setF);
      const b = e.target.closest("[data-bm]"); if (!b) return;
      if (b.dataset.bm === "open") { close(); resume(id); return; }
      const oo = bmGet(); oo.items = oo.items.filter((y) => y.id !== id); bmSet(oo); toast("Shenjuesi u hoq"); close(); if (location.hash.startsWith("#/shenjuesit")) keepY(viewBm);
    });
  }
  function askName(title, v, done) {
    const el = sheet(`<p class="vc-sh-k">${ic("list")}<span>${E(title)}</span></p><form class="vc-newf"><input type="text" maxlength="40" value="${at(v)}" placeholder="Emri i dosjes" aria-label="Emri i dosjes" required><button class="btn primary" type="submit">${ic("check")}</button></form>`, () => {});
    const f = $("form", el), inp = $("input", el);
    setTimeout(() => inp.focus(), 60);
    f.addEventListener("submit", (e) => { e.preventDefault(); const n = inp.value.trim().replace(/\s+/g, " "); if (!n) return; el.remove(); haptic(8); done(n); });
  }

  /* =====================================================================
     5 · PAMJA E LEXIMIT («Aa»)
     ===================================================================== */
  const RD0 = { lh: "n", font: "c", paper: "a" };
  const rdGet = () => Object.assign({}, RD0, get("vc.rd", {}));
  function rdApply() {
    const r = rdGet(), R = D.documentElement;
    R.dataset.vcLh = r.lh; R.dataset.vcFont = r.font; R.dataset.vcPaper = r.paper;
  }
  function rdSheet() {
    const h = H();
    const seg = (k, opts) => `<div class="vc-seg" role="radiogroup">${opts.map(([v, l]) => `<button type="button" role="radio" data-rd="${k}" data-v="${v}" aria-checked="${rdGet()[k] === v}">${l}</button>`).join("")}</div>`;
    const X = W.FSLexo && W.FSLexo.rows();   // te shërbesat: gjuha, rendi, anët, ekrani i ndezur
    const el = sheet(`<p class="vc-sh-k">${ic("type")}<span>Pamja e leximit</span></p>${X ? X.top : ""}
      <div class="vc-rd-row"><span>Madhësia</span><div class="vc-size"><button type="button" data-sz="-1" aria-label="Më të vogla">A−</button><b id="vcSz">${h.readSize(0)}</b><button type="button" data-sz="1" aria-label="Më të mëdha">A+</button></div></div>
      <div class="vc-rd-row"><span>Rreshtat</span>${seg("lh", [["s", "Ngjeshur"], ["n", "Normal"], ["w", "Të gjerë"]])}</div>
      <div class="vc-rd-row"><span>Shkronjat</span>${seg("font", [["c", `<em class="ff-c">Klasike</em>`], ["s", `<em class="ff-s">Të thjeshta</em>`]])}</div>
      <div class="vc-rd-row"><span>Letra</span><div class="vc-paper" role="radiogroup" aria-label="Letra">${[["a", "Si aplikacioni"], ["s", "Sepia"], ["n", "Natë"]].map(([v, l]) => `<button type="button" role="radio" data-rd="paper" data-v="${v}" class="pp-${v}" aria-checked="${rdGet().paper === v}"><i></i><span>${l}</span></button>`).join("")}</div></div>${X ? X.end : ""}`, (e, close, el) => {
      const x = X && e.target.closest("[data-fl]");
      if (x) { X.click(x, el); return; }
      const z = e.target.closest("[data-sz]");
      if (z) { const v = h.readSize(+z.dataset.sz); $("#vcSz", el).textContent = v; haptic(6); return; }
      const b = e.target.closest("[data-rd]"); if (!b) return;
      const r = rdGet(); r[b.dataset.rd] = b.dataset.v; set("vc.rd", r); rdApply(); haptic(6);
      $$(`[data-rd="${b.dataset.rd}"]`, el).forEach((x) => x.setAttribute("aria-checked", String(x === b)));
    });
    el.classList.add("vc-rd");
  }

  /* =====================================================================
     Lidhja me faqet: veglat te koka e lexuesit, rreshti te Profili, kthimi te vendi
     ===================================================================== */
  function deco() {
    const M = readerOn();
    const h = H(); if (!h) return;
    const [L, M2] = h.panes();
    // lexuesi: 🔖 dhe «Aa» te koka (A−/A+ e vjetër fshihet: «Aa» i ka të gjitha)
    $$(".vc-tools", M2).forEach((t) => { if (!M || t.parentNode !== $(":scope > .page-head", M)) t.remove(); });
    if (M) {
      const head = $(":scope > .page-head", M);
      let t = $(".vc-tools", head);
      if (!t) { head.insertAdjacentHTML("beforeend", `<span class="vc-tools"><button class="icon-btn" data-vc="rd" aria-label="Pamja e leximit">${ic("type")}</button><button class="icon-btn vc-bmb" data-vc="bm" aria-label="Shenjues"></button></span>`); t = $(".vc-tools", head); head.classList.add("vc-has"); }
      const on = !!bmOf(norm(location.hash)), b = $(".vc-bmb", t);
      if (b && b.dataset.on !== String(on)) { b.dataset.on = String(on); b.innerHTML = ic(on ? "bookmark-fill" : "bookmark"); b.setAttribute("aria-pressed", String(on)); }
    }
    // Profili: rreshti «Shenjuesit · Vazhdo · Plani» nën numrat
    const pf = $(".pf", L);
    if (pf && !$(".vc-pfrow", pf)) {
      const hero = $(".pf-hero", pf), n = bmGet().items.length, P = activePlans()[0];
      if (hero) hero.insertAdjacentHTML("afterend", `<nav class="vc-pfrow" aria-label="Leximi im">
        <a href="#/shenjuesit">${ic("bookmark")}<span>Shenjuesit</span>${n ? `<small>${n}</small>` : ""}</a>
        <a href="#/vazhdo">${ic("book")}<span>Vazhdo</span></a>
        <a href="#/plani">${ic("calendar")}<span>Plani</span></a></nav>`);
    }
  }
  function has(v) { return v === "plani" || v === "kerko" || v === "shenjuesit" || v === "vazhdo"; }
  async function view(v, parts) {
    if (v === "plani") viewPlan();
    else if (v === "kerko") viewSearch(parts && parts[1] ? parts[1] : null);
    else if (v === "shenjuesit") viewBm();
    else if (v === "vazhdo") viewHist();
  }
  function after() {
    if (live && norm(location.hash) !== live.h) flush();
    deco();
    arrive();
    clearTimeout(saveT);
    saveT = setTimeout(track, 900);
  }

  function init() {
    sprite(); rdApply();
    const h = H(); if (!h) return;
    const [L, M] = h.panes();
    M.addEventListener("scroll", () => { if (!live || !pos(false)) return; clearTimeout(saveT); saveT = setTimeout(save, 700); }, { passive: true });
    // faqet që rindërtohen pa ndryshuar adresën (A−/A+, skedat e Profilit): veglat vihen sërish
    const mo = new MutationObserver(() => { cancelAnimationFrame(mo.r); mo.r = requestAnimationFrame(deco); });
    mo.observe(M, { childList: true }); mo.observe(L, { childList: true });
    addEventListener("pagehide", save);
    D.addEventListener("visibilitychange", () => { if (D.hidden) save(); });
    // kur ndërrohet faqja: vendi i fundit i faqes së vjetër ruhet (nga lëvizja e fundit, ose nga faqja nëse ende shihet);
    // ky dëgjues mund të vijë edhe pasi faqja e re është hapur, ndaj nuk prek gjurmimin e saj
    addEventListener("hashchange", (e) => { let was = ""; try { was = norm(new URL(e.oldURL).hash); } catch (x) { /* */ } if (live && live.h === was) { pos(true, was); flush(); } }, true);
    D.addEventListener("click", (e) => {
      const r = e.target.closest("[data-vc-resume]");
      if (r) { const v = r.dataset.vcResume; e.preventDefault(); resume(/^\d+$/.test(v) ? +v : v); return; }
      const t = e.target.closest("[data-vc]");
      if (t) { e.preventDefault(); if (t.dataset.vc === "bm") bmTap(); else rdSheet(); }
    });
    // telefon: «Vazhdo leximin» hapet si shtresë mbi Lexo (si listat e tjera të titujve)
    if (W.AxLists) W.AxLists["#/vazhdo"] = async () => {
      const hs = histGet();
      // ende asnjë lexim: shtresa hapet gjithsesi (si te listat e tjera), me librat ku nis leximi
      const start = hs.length ? hs.slice(0, 14).map((e, i) => ({ label: e.t + (e.s ? " · " + e.s : ""), icon: ic("book"), badge: (e.p || 0) + "%", invoke: () => resume(i) }))
        : [{ route: "#/psaltiri", label: "Ende asnjë lexim: nis me Psaltirin", icon: ic("book") }, { route: "#/ungjilli", label: "Ungjilli", icon: ic("book") }];
      return { title: "Vazhdo leximin", sym: ic("book"), items: start.concat([{ route: "#/kerko", label: "Kërko në Shkrime", icon: ic("search") }]) };
    };
  }

  W.FSVecori = Object.freeze({ look: rdSheet, has, view, after, lexoHtml, planSub, reminders, resume });
  // app.js (që krijon urën) ngarkohet pas këtij skedari: nis sapo ura të jetë gati
  let tries = 0;
  const boot = () => { if (W.FSVecoriHost) init(); else if (tries++ < 400) setTimeout(boot, 25); };
  boot();
})();
