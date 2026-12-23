/* Fjala e Shenjtë · Arritjet: detyrat e ditës, seria, medaljet, albumi i ikonave, sendet e dyqanit (kozmetike) dhe qendra «Arritjet e mia».
   Gjithçka ruhet për çdo profil te fs.arg.<pid>; blerjet e kozmetikave jetojnë te portofoli (fs.coins.<pid>.own / .sel).
   Vlerat (çmime, shpërblime) vijnë nga data/dyqani.json përmes FSCoins (autori i ndryshon nga Admin › Dyqani).
   Pa presion: asnjë numërim mbrapsht, asnjë ndëshkim për ditë të humbura, asnjë shpërblim i rastësishëm, asnjë renditje njerëzish. */
(() => {
  "use strict";
  let H = null;
  const C = () => window.FSCoins;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const pad = (n) => String(n).padStart(2, "0");
  const isoDay = (d) => { d = d || new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const dnum = (iso) => { const [y, m, d] = String(iso).split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) => (H ? H.esc(s) : String(s == null ? "" : s));
  const MUAJ = ["Janar", "Shkurt", "Mars", "Prill", "Maj", "Qershor", "Korrik", "Gusht", "Shtator", "Tetor", "Nëntor", "Dhjetor"];
  const ymName = (ym) => `${MUAJ[+ym.slice(5, 7) - 1]} ${ym.slice(0, 4)}`;
  const R = () => C().cfg().rewards;
  const obj = (o, d) => (o && typeof o === "object" && !Array.isArray(o) ? o : d);

  /* ---------- gjendja e profilit ---------- */
  let _s = null, _pid = null;
  function norm(o) {
    o = obj(o, {});
    o.q = Object.assign({ d: "", ids: [], done: {}, bonus: 0 }, obj(o.q, {}));
    if (!Array.isArray(o.q.ids)) o.q.ids = [];
    o.q.done = obj(o.q.done, {});
    o.s = Object.assign({ n: 0, best: 0, last: "", gifts: {}, shield: 0 }, obj(o.s, {}));
    o.s.gifts = obj(o.s.gifts, {});
    o.m = obj(o.m, {});
    o.c = Object.assign({ loje: 0, lexim: 0, kanuni: 0, rruga: 0, thenie: 0, qiri: 0, detyra: 0, kath: {}, dd: { d: "", k: {} } }, obj(o.c, {}));
    o.c.kath = obj(o.c.kath, {}); o.c.dd = Object.assign({ d: "", k: {} }, obj(o.c.dd, {})); o.c.dd.k = obj(o.c.dd.k, {});
    o.al = obj(o.al, {}); o.am = obj(o.am, {});
    o.lamp = Object.assign({ until: 0, n: 0 }, obj(o.lamp, {}));
    return o;
  }
  const KEY = () => "arg." + H.pid();
  function S() { const id = H.pid(); if (_s && _pid === id) return _s; _s = norm(H.store.get(KEY(), {})); _pid = id; return _s; }
  const save = () => { try { H.store.set(KEY(), S()); } catch (e) { /* */ } };

  /* ---------- njoftimet (një nga një, të buta) ---------- */
  const QUE = []; let busy = false;
  function banner(o) { QUE.push(o); if (!busy) nextBanner(); }
  function nextBanner() {
    const o = QUE.shift();
    if (!o) { busy = false; return; }
    busy = true;
    const el = document.createElement("div");
    el.className = "arg-ban" + (o.cls ? " " + o.cls : ""); el.setAttribute("role", "status"); el.setAttribute("lang", "sq");
    el.innerHTML = o.html;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("in"));
    setTimeout(() => { el.classList.remove("in"); setTimeout(() => { el.remove(); nextBanner(); }, 300); }, o.ms || 2600);
  }
  const plus = (n) => (n > 0 ? `<em class="arg-pl">${C().coin()}+${n}</em>` : "");
  function celebrate() {
    if (reduced()) return;
    document.querySelectorAll(".arg-cele").forEach((e) => e.remove());
    const el = document.createElement("div");
    el.className = "arg-cele"; el.setAttribute("aria-hidden", "true");
    let h = "<u></u>";
    for (let i = 0; i < 18; i++) h += `<i style="--x:${Math.round(Math.random() * 100)}%;--d:${(Math.random() * 0.7).toFixed(2)}s;--s:${(0.6 + Math.random() * 0.9).toFixed(2)}"></i>`;
    el.innerHTML = h;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  /* ---------- fletët ---------- */
  function sheet(inner) {
    $$(".arg-sheet").forEach((e) => e.remove());
    const el = document.createElement("div");
    el.className = "sheet update-sheet cn-sheet arg-sheet"; el.setAttribute("lang", "sq");
    el.innerHTML = `<div class="sheet-card update-card glass cn-card" role="dialog" aria-modal="true">${inner}</div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("open"));
    const close = () => { el.classList.remove("open"); setTimeout(() => el.remove(), 260); };
    el.addEventListener("click", (e) => { if (e.target === el || e.target.closest("[data-x]")) close(); else if (e.target.closest("a[href]")) setTimeout(close, 0); });
    addEventListener("hashchange", close, { once: true });
    return { el, close };
  }

  /* =====================================================================
     DETYRAT E DITËS
     ===================================================================== */
  const POOL = [
    { id: "ungjilli", t: "Lexo Ungjillin ose Apostullin e ditës", h: "#/dita/ungjilli", ic: "book" },
    { id: "kathizma", t: "Lexo një Kathizmë", h: "#/kathizma", ic: "scroll" },
    { id: "kanuni", t: "Lutja e mëngjesit ose e mbrëmjes", h: "#/kanuni", ic: "sunrise" },
    { id: "qiri", t: "Ndiz një qiri", h: "#/lutja", ic: "candle" },
    { id: "loje", t: "Luaj një lojë", h: "#/kuiz", ic: "lyre" },
    { id: "rruga", t: "Një hap te «Rruga ime»", h: "#/shpirti", ic: "cross" },
    { id: "thenie", t: "Lexo një thënie të Etërve", h: "#/kreu/theniet", ic: "quote" },
    { id: "ikona", t: "Shiko ikonën e ditës", h: "#/ikona", ic: "image" },
  ];
  const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; };
  function quests() {
    const s = S(), t = isoDay();
    if (s.q.d !== t) {
      let seed = hash(t + H.pid());
      const r = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
      const a = POOL.map((x) => x.id);
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
      s.q = { d: t, ids: a.slice(0, 3), done: {}, bonus: 0 };
      save();
    }
    return s.q;
  }
  const qDone = () => { const q = quests(); return q.ids.filter((id) => q.done[id]).length; };
  function complete(id) {
    const q = quests();
    if (!q.ids.includes(id) || q.done[id]) return;
    q.done[id] = Date.now();
    const r = R(), all = q.ids.every((x) => q.done[x]);
    if (r.detyra) C().grant(r.detyra, "Detyrat e ditës", "detyra");
    streakTouch();
    if (all && !q.bonus) {
      q.bonus = 1; S().c.detyra++; save();
      if (r.detyra_bonus) C().grant(r.detyra_bonus, "Bonus: të tria detyrat", "detyra");
      celebrate();
      banner({ cls: "gold", html: `<span class="arg-bi">${H.icon("check")}</span><span class="arg-bt"><b>Të tria detyrat u kryen</b><small>Dita e plotë</small></span>${plus(r.detyra_bonus)}`, ms: 3400 });
      try { H.haptic([20, 40, 20]); } catch (e) { /* */ }
    } else {
      save();
      const d = POOL.find((x) => x.id === id);
      banner({ html: `<span class="arg-bi">${H.icon("check")}</span><span class="arg-bt"><b>Detyra u kry</b><small>${esc(d ? d.t : "")}</small></span>${plus(r.detyra)}`, ms: 2200 });
    }
    medalCheck(); notify();
  }

  /* ---------- seria ---------- */
  function streakTouch() {
    const s = S(), st = s.s, t = isoDay();
    if (st.last === t) return;
    let n = 1;
    if (st.last) {
      const gap = dnum(t) - dnum(st.last);
      if (gap === 1) n = st.n + 1;
      else if (gap === 2 && C().use("mbrojtja_serise")) {   // një ditë e humbur: Mbrojtja e serisë e ruan
        n = st.n + 1; st.shield = (st.shield || 0) + 1;
        banner({ html: `<span class="arg-bi">${shieldSvg()}</span><span class="arg-bt"><b>Mbrojtja e serisë u përdor</b><small>Seria vazhdon</small></span>` });
      }
    }
    st.n = n; st.last = t; st.best = Math.max(st.best || 0, n);
    const r = R();
    [[7, r.seria_7], [30, r.seria_30], [100, r.seria_100]].forEach(([d, amt]) => {
      if (n >= d && !st.gifts[d]) {
        st.gifts[d] = 1;
        if (amt) C().grant(amt, "Seria · " + d + " ditë", "seria");
        banner({ cls: "gold", html: `<span class="arg-bi">${flameSvg()}</span><span class="arg-bt"><b>${d} ditë rresht</b><small>Dhuratë për seri</small></span>${plus(amt)}`, ms: 3200 });
        celebrate();
      }
    });
    save();
  }
  function streakNow() {
    const st = S().s, t = isoDay();
    if (!st.last) return { n: 0, today: false };
    const gap = dnum(t) - dnum(st.last);
    if (gap <= 0) return { n: st.n, today: true };
    if (gap === 1) return { n: st.n, today: false };
    if (gap === 2 && C().has("mbrojtja_serise")) return { n: st.n, today: false, shield: true };
    return { n: 0, today: false };
  }

  /* ---------- ndjekja e veprimeve ---------- */
  // një veprim numërohet një herë në ditë për çdo id (që lëvizja e përsëritur e faqes të mos e shtojë)
  function once(key) {
    const dd = S().c.dd, t = isoDay();
    if (dd.d !== t) { dd.d = t; dd.k = {}; }
    if (dd.k[key]) return false;
    dd.k[key] = 1; return true;
  }
  function on(cat, id) {   // thirret nga FSCoins.earn
    if (!H) return;
    id = String(id || "");
    const s = S();
    if (cat === "read") {
      if (/^kath:/.test(id)) { if (once(id)) { s.c.kath[id.slice(5)] = 1; save(); } complete("kathizma"); }
      else if (/^kanuni:/.test(id)) { if (once(id)) { s.c.kanuni++; save(); } complete("kanuni"); }
      else { if (once("r:" + id)) { s.c.lexim++; save(); } if (/^dita(\/|$)/.test(id)) complete("ungjilli"); }
    } else if (cat === "once") {
      if (/^way:/.test(id)) { if (once(id)) { s.c.rruga++; save(); } complete("rruga"); }
    }
    medalCheck();
  }
  function act(what) {
    if (!H) return;
    const s = S();
    if (what === "qiri") { s.c.qiri++; save(); complete("qiri"); }
    else if (what === "loje") { s.c.loje++; save(); complete("loje"); }
    else if (what === "thenie") { if (once("thenie")) { s.c.thenie++; save(); } complete("thenie"); }
    medalCheck(); notify();
  }
  // faqet që llogariten pasi qëndrohet aty pak (Ungjilli e Apostulli i ditës, Thëniet, Veprat e Etërve)
  let dwellT = 0;
  function dwell() {
    clearTimeout(dwellT);
    if (!H || document.hidden) return;
    const h = location.hash || "#/";
    let ms = 0, fn = null;
    if (/^#\/dita\/(ungjilli|apostulli)/.test(h)) { ms = 10000; fn = () => on("read", h.replace(/^#\//, "")); }
    else if (/^#\/veprat/.test(h)) { ms = 12000; fn = () => act("thenie"); }
    else if (/^#\/(kreu(\/theniet)?)?$/.test(h) || h === "#") { ms = 8000; fn = () => { const t = $(".kr-tabs [data-kr][aria-selected=\"true\"]"); if ((!t || t.dataset.kr === "theniet") && $("#app[data-view=\"feed\"]")) act("thenie"); }; }
    if (!fn) return;
    dwellT = setTimeout(() => { if (!document.hidden && (location.hash || "#/") === h) { try { fn(); } catch (e) { /* */ } } }, ms);
  }

  /* =====================================================================
     MEDALJET
     ===================================================================== */
  const store = (k, d) => H.store.get(k, d);
  const candleN = () => {
    const l = obj(store("candleLog." + H.pid(), {}), {});
    let n = 0; Object.keys(l).forEach((k) => { if (Array.isArray(l[k])) n += l[k].length; });
    return Math.max(n, S().c.qiri, (store("candles." + H.pid(), []) || []).length);
  };
  const kathN = () => { const a = new Set(S().c.kath ? Object.keys(S().c.kath) : []); const d = obj(store("kath", {}), {}).done; if (Array.isArray(d)) d.forEach((x) => a.add(String(x))); return a.size; };
  const albumN = () => Object.keys(S().al).length;
  const albumMonths = () => Object.keys(S().am).length;
  const MEDALS = [
    ["qiri1", "b", "Qiriri i parë", "Ndiz një qiri", "candle", () => [candleN(), 1]],
    ["qiri40", "a", "Dyzet qirinj", "Ndiz 40 qirinj", "candle", () => [candleN(), 40]],
    ["qiri100", "o", "Njëqind qirinj", "Ndiz 100 qirinj", "candle", () => [candleN(), 100]],
    ["kath1", "b", "Kathizma e parë", "Lexo një Kathizmë", "scroll", () => [kathN(), 1]],
    ["kath10", "a", "Dhjetë Kathizma", "Lexo 10 Kathizma", "scroll", () => [kathN(), 10]],
    ["kath20", "o", "Psaltiri e plotë", "Lexo të 20 Kathizmat", "book", () => [kathN(), 20]],
    ["seria7", "b", "Një javë", "Seri 7 ditë rresht", "sunrise", () => [S().s.best, 7]],
    ["seria30", "a", "Një muaj", "Seri 30 ditë rresht", "sunrise", () => [S().s.best, 30]],
    ["seria100", "o", "Njëqind ditë", "Seri 100 ditë rresht", "sun", () => [S().s.best, 100]],
    ["loje1", "b", "Loja e parë", "Luaj një lojë", "lyre", () => [S().c.loje, 1]],
    ["loje30", "a", "Tridhjetë lojëra", "Luaj 30 lojëra", "lyre", () => [S().c.loje, 30]],
    ["kung1", "b", "Kungimi i parë", "Shëno një Kungim te Ditari", "cross", () => [(store("kungimi", []) || []).length, 1]],
    ["kung3", "a", "Tre Kungime", "Shëno 3 Kungime te Ditari", "cross", () => [(store("kungimi", []) || []).length, 3]],
    ["det1", "b", "Dita e plotë", "Kryej të tria detyrat e një dite", "check", () => [S().c.detyra, 1]],
    ["det10", "a", "Dhjetë ditë të plota", "Kryej të tria detyrat në 10 ditë", "check", () => [S().c.detyra, 10]],
    ["alb1", "b", "Ikona e parë", "Mblidh një ikonë në Album", "image", () => [albumN(), 1]],
    ["alb50", "a", "Pesëdhjetë ikona", "Mblidh 50 ikona në Album", "image", () => [albumN(), 50]],
    ["albmuaj", "o", "Muaj i plotë", "Mblidh të gjitha ikonat e një muaji", "calendar", () => [albumMonths(), 1]],
    ["lex1", "b", "Leximi i parë", "Lexo një shërbesë deri në fund", "letter", () => [S().c.lexim, 1]],
    ["lex25", "a", "Njëzet e pesë lexime", "Lexo 25 shërbesa deri në fund", "letter", () => [S().c.lexim, 25]],
    ["kanuni7", "b", "Shtatë lutje", "Lutja e mëngjesit ose e mbrëmjes, 7 ditë", "sunrise", () => [S().c.kanuni, 7]],
    ["rruga10", "a", "Dhjetë hapa", "10 hapa te «Rruga ime»", "cross", () => [S().c.rruga, 10]],
    ["thenie7", "b", "Fjala e Etërve", "Lexo thëniet e Etërve 7 ditë", "quote", () => [S().c.thenie, 7]],
    ["shop1", "b", "Dyqani i parë", "Bli një send nga Dyqani", "heart", () => [C().ownN(), 1]],
    ["shop5", "o", "Koleksioni", "Zotëro 5 sende nga Dyqani", "heart", () => [C().ownN(), 5]],
    ["kandil", "b", "Kandili i ndezur", "Ndiz kandilin e ikonës", "candle", () => [S().lamp.n, 1]],
  ].map(([id, t, name, goal, ic, ev]) => ({ id, t, name, goal, ic, ev }));
  const TIER = { b: "medalje_bronz", a: "medalje_argjend", o: "medalje_ar" };
  const TIERN = { b: "bronz", a: "argjend", o: "ar" };
  function medalCheck() {
    if (!H) return;
    const s = S(), fresh = [];
    MEDALS.forEach((m) => { if (s.m[m.id]) return; let v; try { v = m.ev(); } catch (e) { return; } if (v[0] >= v[1]) { s.m[m.id] = Date.now(); fresh.push(m); } });
    if (!fresh.length) return;
    save();
    const r = R(), tot = fresh.reduce((a, m) => a + (r[TIER[m.t]] || 0), 0);
    if (tot) C().grant(tot, fresh.length === 1 ? "Medalje: " + fresh[0].name : fresh.length + " medalje", "medalje");
    if (fresh.length > 2) banner({ cls: "gold", html: `<span class="arg-bi">${medalSvg(fresh[0], false)}</span><span class="arg-bt"><b>${fresh.length} medalje të reja</b><small>Shiko koleksionin</small></span>${plus(tot)}`, ms: 3200 });
    else fresh.forEach((m) => banner({ cls: "gold", html: `<span class="arg-bi">${medalSvg(m, false)}</span><span class="arg-bt"><b>${esc(m.name)}</b><small>Medalje ${TIERN[m.t]}</small></span>${plus(r[TIER[m.t]] || 0)}`, ms: 3200 }));
    celebrate();
    try { H.haptic([20, 40, 20]); } catch (e) { /* */ }
    notify();
  }
  function mountDefs() {
    if ($("#arg-sym")) return;
    const d = document.createElement("div");
    d.id = "arg-sym"; d.setAttribute("aria-hidden", "true"); d.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    d.innerHTML = `<svg width="0" height="0"><defs>
      <radialGradient id="arg-gb" cx=".35" cy=".28" r=".9"><stop offset="0" stop-color="#f3c39a"/><stop offset=".55" stop-color="#c47a3c"/><stop offset="1" stop-color="#7b4318"/></radialGradient>
      <radialGradient id="arg-ga" cx=".35" cy=".28" r=".9"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#b9c1cb"/><stop offset="1" stop-color="#6f7a87"/></radialGradient>
      <radialGradient id="arg-go" cx=".35" cy=".28" r=".9"><stop offset="0" stop-color="#fff3bd"/><stop offset=".5" stop-color="#e6b948"/><stop offset="1" stop-color="#8d5c10"/></radialGradient>
      <linearGradient id="arg-fl" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#f08a24"/><stop offset=".6" stop-color="#ffc94a"/><stop offset="1" stop-color="#fff3c2"/></linearGradient></defs></svg>`;
    document.body.appendChild(d);
  }
  const GR = { b: "arg-gb", a: "arg-ga", o: "arg-go" }, EDGE = { b: "#6a3a14", a: "#59626e", o: "#7d5210" }, INK = { b: "#4a2508", a: "#323a44", o: "#5a3a06" };
  function medalSvg(m, locked) {
    const t = m.t;
    return `<svg class="arg-md${locked ? " lock" : ""}" viewBox="0 0 64 76" aria-hidden="true" focusable="false">
      <path d="M19 1h11l5 24H22z" fill="#8a2230"/><path d="M45 1H34l-5 24h13z" fill="#b83245"/><path d="M30 1h4l-1 24h-2z" fill="#6e1824" opacity=".6"/>
      <circle cx="32" cy="45" r="26" fill="url(#${GR[t]})" stroke="${EDGE[t]}" stroke-width="1.6"/>
      <circle cx="32" cy="45" r="20.5" fill="none" stroke="${EDGE[t]}" stroke-opacity=".55" stroke-width="1.2"/>
      <circle cx="32" cy="45" r="22.6" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1"/>
      <path d="M13 34a21 21 0 0 1 14-10" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round" fill="none"/>
      <svg x="19" y="32" width="26" height="26" viewBox="0 0 24 24" style="color:${INK[t]}"><use href="#i-${m.ic}"/></svg></svg>`;
  }
  const flameSvg = () => `<svg class="arg-fl" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5c3.5 3.6 6 6.4 6 10.2A6 6 0 0 1 6 12.7c0-2 1-3.4 2.2-4.8.4 1.4 1.1 2.1 1.9 2.4C9.6 7.6 10.4 4.8 12 2.5z" fill="url(#arg-fl)" stroke="#a45a10" stroke-width="1"/></svg>`;
  const shieldSvg = () => `<svg class="cn-sh" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 20 5.6v6c0 4.7-3.2 8.2-8 10-4.8-1.8-8-5.3-8-10v-6z" fill="#e6c25f" stroke="#7d5210" stroke-width="1.2"/><path d="M12 7v9M8.6 10.2h6.8" stroke="#6e460c" stroke-width="1.6" stroke-linecap="round"/></svg>`;

  /* =====================================================================
     ALBUMI I IKONAVE
     ===================================================================== */
  const curYm = () => isoDay().slice(0, 7);
  function monthOver(ym) {
    const now = new Date(), cy = curYm();
    if (ym < cy) return true;
    if (ym > cy) return false;
    const last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    return now.getDate() >= last;
  }
  async function monthSet(ym) {   // { files: [{file, day}], days }
    const { groups } = await H.monthIcons(ym.slice(5, 7));
    const out = [];
    Object.keys(groups).filter((d) => d.startsWith(ym)).sort().forEach((d) => groups[d].forEach((im) => out.push({ file: im.file, day: d, im })));
    return out;
  }
  async function albumCheck(ym) {
    try {
      const s = S();
      if (!ym || s.am[ym] || !monthOver(ym)) return;
      const set = await monthSet(ym);
      if (!set.length || !set.every((x) => s.al[x.file])) return;
      if (S().am[ym]) return;
      S().am[ym] = Date.now(); save();
      const amt = R().albumi_muaji;
      if (amt) C().grant(amt, "Albumi · " + ymName(ym), "album");
      celebrate();
      banner({ cls: "gold", html: `<span class="arg-bi">${H.icon("image")}</span><span class="arg-bt"><b>Muaji i plotë</b><small>${esc(ymName(ym))}</small></span>${plus(amt)}`, ms: 3400 });
      medalCheck(); notify();
    } catch (e) { /* */ }
  }
  function icon(file, day) {   // thirret kur një ikonë shihet ose shkarkohet
    if (!H || !file) return;
    const s = S(), fresh = !s.al[file];
    day = /^\d{4}-\d\d-\d\d$/.test(day) ? day : isoDay();
    if (fresh) { s.al[file] = day; save(); }   // 18.12.2026: pa njoftimin «Ikonë e re në Album» (ikona ruhet në album në heshtje)
    complete("ikona");
    if (fresh) { medalCheck(); albumCheck(day.slice(0, 7)); notify(); }
  }

  /* =====================================================================
     KOZMETIKAT E DYQANIT
     ===================================================================== */
  const inRange = (a, b) => { const t = isoDay(); return t >= a && t <= b; };
  const seasonOf = {
    pashke: () => { const y = new Date().getFullYear(), P = H.pascha(y), f = (o) => isoDay(new Date(P.getFullYear(), P.getMonth(), P.getDate() + o)); return inRange(f(-7), f(49)); },
    lindja: () => { const t = isoDay(), m = t.slice(5); return m >= "12-20" || m <= "01-10"; },
  };
  const SEASON_T = { pashke: "Nga E Diela e Vaieve deri në Pendikostia", lindja: "20 dhjetor – 10 janar" };
  const CAT = [
    { id: "qiri_pashke", g: "qiri", v: "pashke", sec: "Qirinj për festat", t: "Qiri i Pashkës", d: "I kuq, për Pashkën", season: "pashke" },
    { id: "qiri_lindja", g: "qiri", v: "lindja", sec: "Qirinj për festat", t: "Qiri i Krishtlindjes", d: "Blu e ar, për Krishtlindjen", season: "lindja" },
    { id: "kandili", g: "kandil", v: "", sec: "Kandili", t: "Kandili i ikonës", d: "Digjet 7 ditë te Qiriri" },
    { id: "tema_kremtimi", g: "tema", v: "kremtimi", sec: "Ngjyrat ekskluzive", t: "Kremtimi", d: "E çelët, e kuqe me ar", sw: ["#fbf4ea", "#fffaf2", "#b02a33", "#e0b44f"] },
    { id: "tema_mesnate", g: "tema", v: "mesnate", sec: "Ngjyrat ekskluzive", t: "Mesnata e Kishës", d: "E errët, indigo me ar", sw: ["#0b1022", "#151b34", "#e6c676", "#5a6fd6"] },
    { id: "tema_porfiri", g: "tema", v: "porfiri", sec: "Ngjyrat ekskluzive", t: "Porfiri", d: "E errët, purpur me ar", sw: ["#160c1c", "#281634", "#e8c777", "#8e3aa6"] },
    { id: "korniza_ari", g: "korniza", v: "ari", sec: "Kornizat e ikonës", t: "Kornizë e artë", d: "Për ikonën e ditës" },
    { id: "korniza_bizant", g: "korniza", v: "bizant", sec: "Kornizat e ikonës", t: "Kornizë bizantine", d: "Dyfishe, ari e bordo" },
  ];
  const THEMES = { kremtimi: "tema_kremtimi", mesnate: "tema_mesnate", porfiri: "tema_porfiri" };
  const catOf = (id) => CAT.find((x) => x.id === id);
  const inSeason = (it) => !it.season || C().free() || !!C().holidayFree?.() || seasonOf[it.season]();
  const themeLocked = (k) => !!THEMES[k] && !C().owned(THEMES[k]);
  function themeMark(k) {
    if (!THEMES[k]) return "";
    const own = C().owned(THEMES[k]), p = C().price(THEMES[k]);
    return own ? `<b class="arg-tm own" aria-hidden="true">${C().coin()}</b>` : `<b class="arg-tm" aria-hidden="true">${p ? C().coin() + p : "Falas"}</b>`;
  }
  function applyFx() {
    if (!H) return;
    const r = document.documentElement, f = C().sel("korniza");
    if (f && C().owned("korniza_" + f)) r.dataset.arFrame = f; else delete r.dataset.arFrame;
  }
  // blerja: kontrollon sezonin, çmimin e monedhat dhe e mban përgjithmonë; kthen true kur sendi është i yti
  async function purchase(id) {
    const it = catOf(id); if (!it) return false;
    await C().ensure();
    if (C().owns(id)) return true;
    if (!inSeason(it)) { H.toast("Blihet në sezonin e vet"); return false; }
    const p = C().free() ? 0 : C().price(id), bal = C().bal();
    return new Promise((resolve) => {
      let done = false;
      const fin = (v) => { if (done) return; done = true; S_.close(); resolve(v); };
      const S_ = sheet(bal >= p
        ? `<div class="cn-ic">${preview(it)}</div><h2>${esc(it.t)}</h2><p class="cn-sub">Ke ${C().coin()}<b>${bal}</b> monedha · mbahet përgjithmonë</p>
           <button class="btn primary upd-go" data-a="buy">${C().coin()}<span>${p ? "Bli · " + p : "Merre falas"}</span></button><button class="btn upd-later" data-a="no">Më vonë</button>`
        : `<div class="cn-ic">${C().coin("big")}</div><h2>Të duhen ${p} monedha</h2><p class="cn-sub">Ke ${C().coin()}<b>${bal}</b> · të mungojnë ${p - bal}</p>
           <div class="cn-ways"><a class="cn-way" href="#/arritjet">${H.icon("check")}<span>Detyrat e ditës</span></a><a class="cn-way" href="#/kuiz">${H.icon("play")}<span>Luaj një lojë</span></a></div>
           <button class="btn upd-later" data-a="no">Mbyll</button>`);
      S_.el.addEventListener("click", async (e) => {
        const b = e.target.closest("[data-a]"); if (!b) return;
        if (b.dataset.a === "buy") { if (!inSeason(it) || (C().free()?0:C().price(id))>p) { H.toast("Oferta mbaroi. Provo përsëri."); return fin(false); } const ok = await C().buyOwn(id,p); if (ok) { try { H.haptic([15, 30, 15]); } catch (x) { /* */ } medalCheck(); applyFx(); notify(); } fin(ok); } else fin(false);
      });
      S_.el.addEventListener("click", (e) => { if (e.target === S_.el) fin(false); });
    });
  }
  function preview(it) {
    if (it.g === "tema") return `<i class="th-pv arg-th" style="--b:${it.sw[0]};--c:${it.sw[1]};--a:${it.sw[2]};--g:${it.sw[3]}"><em></em><s></s><u></u></i>`;
    if (it.g === "qiri") return `<i class="arg-cp k-${it.v}" aria-hidden="true"><u></u></i>`;
    if (it.g === "kandil") return lampSvg(true, "arg-lp-sm");
    return `<i class="arg-fr f-${it.v}" aria-hidden="true"><s></s></i>`;
  }
  const curSel = (it) => (it.g === "tema" ? H.store.get("theme", "auto") === it.v : it.g === "qiri" || it.g === "korniza" ? C().sel(it.g) === it.v : false);
  function rowHtml(it) {
    const own = C().owned(it.id), season = inSeason(it), on = own && curSel(it);
    let act;
    if (!own) act = season ? `<button type="button" class="btn primary arg-b" data-buy="${it.id}">${C().coin()}<span>${C().free() || !C().price(it.id) ? "Merre falas" : "Bli · " + C().price(it.id)}</span></button>` : `<button type="button" class="btn arg-b" disabled>Në sezon</button>`;
    else if (it.season && !season) act = `<button type="button" class="btn arg-b" disabled>Në sezon</button>`;
    else if (it.g === "kandil") act = `<a class="btn arg-b" href="#/lutja">Te Qiriri</a>`;
    else act = `<button type="button" class="btn arg-b${on ? " on" : ""}" data-use="${it.id}" aria-pressed="${on}">${on ? "Në përdorim" : "Përdor"}</button>`;
    const sub = own ? `<span class="arg-own">E jotja</span>${it.season && !season ? ` · <small>Përdoret në sezon</small>` : ""}` : it.season && !season ? `<small>${esc(SEASON_T[it.season])}</small>` : `${C().priceChip(it.id)}`;
    return `<li class="arg-row${own ? " own" : ""}" data-id="${it.id}"><span class="arg-pv">${preview(it)}</span><span class="arg-nm"><b>${esc(it.t)}</b><small>${esc(it.d)}</small><span class="arg-st">${sub}</span></span>${act}</li>`;
  }
  function shopHtml() {
    const secs = []; CAT.forEach((it) => { if (!secs.includes(it.sec)) secs.push(it.sec); });
    return `<div class="arg-shop">${secs.map((sc) => `<h2 class="hub-h">${esc(sc)}</h2><ul class="arg-list glass">${CAT.filter((x) => x.sec === sc).map(rowHtml).join("")}</ul>`).join("")}</div>`;
  }
  const shopBindings=new WeakMap();let activeQiriAbort=null;
  function shopBind(root) {
    const box = $(".arg-shop", root); if (!box) return;
    shopBindings.get(root)?.abort();const ctrl=new AbortController();shopBindings.set(root,ctrl);const busy=new Set();
    const paint = () => { const current=$(".arg-shop",root); if(current)current.outerHTML=shopHtml(); };
    root.addEventListener("click", async (e) => {
      const b = e.target.closest(".arg-shop [data-buy], .arg-shop [data-use]"); if (!b) return;
      if (b.dataset.buy) { const id = b.dataset.buy;if(busy.has(id))return;busy.add(id);b.disabled=true;try { if (await purchase(id)) { const it = catOf(id); if (it.g !== "kandil") await useItem(it, true); H.toast("U bë e jotja: " + it.t); } } finally{busy.delete(id);paint();} }
      else { await useItem(catOf(b.dataset.use)); paint(); }
    },{signal:ctrl.signal});
  }
  async function useItem(it, quiet) {
    if (!it || !C().owned(it.id) || !inSeason(it)) return;
    if (it.g === "tema") { H.store.set("theme", it.v); try { window.FSTheme && FSTheme(); } catch (e) { /* */ } }
    else if (it.g === "qiri" || it.g === "korniza") C().setSel(it.g, C().sel(it.g) === it.v && !quiet ? "" : it.v);
    applyFx(); H.haptic(8);
  }
  // qiriri në faqen e qirinjve: stili aktiv (vetëm në sezon) shkruhet te qiriri premium
  const candleSkin = () => { const v = C().sel("qiri"), it = CAT.find((x) => x.g === "qiri" && x.v === v); return it && C().owned(it.id) && inSeason(it) ? v : ""; };
  function skinHtml() {
    // Shfaq gjithmonë të dy stilet, edhe nëse përdoruesi ende nuk i ka blerë.
    const styles = CAT.filter(x=>x.g==="qiri"), cur=candleSkin();
    return `<p class="qr-chips-t">Stili i qiririt premium</p><div class="arg-skins" role="group" aria-label="Stili i qiririt">
      <button type="button" data-skin="" aria-pressed="${!cur}">Standard</button>${styles.map(x=>{const own=C().owned(x.id),season=inSeason(x);return `<button type="button" data-skin="${x.v}" aria-pressed="${cur===x.v}"${season?"":' disabled'}>${preview(x)}<span>${esc(x.t)}</span><small>${!season?esc(SEASON_T[x.season]):own?"E jotja":C().priceChip(x.id)}</small></button>`;}).join("")}</div>`;
  }
  /* kandili i ikonës: digjet 7 ditë */
  const LAMP_MS = 7 * 864e5;
  function lampSvg(lit, cls) {
    return `<svg class="arg-lamp-svg${lit ? " lit" : ""}${cls ? " " + cls : ""}" viewBox="0 0 64 96" aria-hidden="true"><defs><radialGradient id="arg-lg${cls ? "s" : ""}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd27a" stop-opacity=".85"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient></defs>
      <path d="M32 0v22" stroke="#8d6a1c" stroke-width="2"/><path d="M26 22h12l-2 6H28z" fill="#c8932a" stroke="#7d5210" stroke-width="1"/>
      <circle class="arg-glow" cx="32" cy="58" r="30" fill="url(#arg-lg${cls ? "s" : ""})"/>
      <path d="M14 36h36c0 18-8 32-18 32S14 54 14 36z" fill="#f3d9a0" fill-opacity=".55" stroke="#c8932a" stroke-width="2"/>
      <path d="M17 44h30c-1 12-7 20-15 20s-14-8-15-20z" fill="#e9b04a" fill-opacity=".6"/>
      <path d="M26 70h12v6H26z" fill="#c8932a" stroke="#7d5210" stroke-width="1"/><path d="M22 76h20l-3 8H25z" fill="#b07d1c" stroke="#7d5210" stroke-width="1"/>
      <path class="arg-flame" d="M32 36c4 4 6 7 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 .6 1.4 1.4 2 2.4 2.2C30.6 41 31 38.5 32 36z" fill="url(#arg-fl)" stroke="#c46a12" stroke-width=".8"/></svg>`;
  }
  const lampLeft = () => Math.min(LAMP_MS, Math.max(0, S().lamp.until - Date.now()));
  function lampHtml() {
    const own = C().owned("kandili"), left = lampLeft(), lit = left > 0, days = Math.ceil(left / 864e5);
    if (!own) return `<a class="arg-lamp-teaser" href="#/dyqani">${lampSvg(false, "arg-lp-sm")}<span><b>Kandili i ikonës</b><small>Digjet 7 ditë · Dyqani</small></span><i aria-hidden="true">›</i></a>`;
    return `<div class="arg-lamp${lit ? " lit" : ""}">${lampSvg(lit)}<div class="arg-lamp-t"><b>Kandili i ikonës</b>
      <small>${lit ? `Digjet edhe ${days} ${days === 1 ? "ditë" : "ditë"}` : "Ndize para ikonës"}</small>
      ${lit ? `<span class="arg-lamp-bar"><i style="width:${Math.max(4, Math.round(left / LAMP_MS * 100))}%"></i></span>` : `<button type="button" class="btn primary arg-lamp-go" data-lamp>${H.icon("candle")}<span>Ndiz kandilin</span></button>`}</div></div>`;
  }
  function mountQiri(box) {
    if (!H || !box) return;
    activeQiriAbort?.abort();const ctrl=new AbortController();activeQiriAbort=ctrl;
    const sk = $(".qr-skin", box), lp = $(".qr-lamp", box);let purchasing=false;
    const paint = () => { if (sk) sk.innerHTML = skinHtml(); if (lp) lp.innerHTML = lampHtml(); };
    paint();C().ensure().then(()=>{if(box.isConnected&&!ctrl.signal.aborted)paint();});
    addEventListener("fs-holiday",paint,{signal:ctrl.signal});
    box.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-skin]");
      if (b && !b.disabled) {
        if(purchasing)return;const v=b.dataset.skin,it=CAT.find(x=>x.g==="qiri"&&x.v===v);
        if(it && !inSeason(it))return;
        if(it && !C().owned(it.id)){purchasing=true;b.disabled=true;try{if(!(await purchase(it.id))){paint();return;}}finally{purchasing=false;}}
        if(!box.isConnected)return;
        C().setSel("qiri",v);H.haptic(6);paint();
        box.dispatchEvent(new CustomEvent("fs-candle-skin",{detail:v}));return;
      }
      if (e.target.closest("[data-lamp]")) {
        const s = S(); s.lamp.until = Date.now() + LAMP_MS; s.lamp.n++; save(); H.haptic([12, 30, 12]);
        banner({ cls: "mini", html: `<span class="arg-bi">${H.icon("candle")}</span><span class="arg-bt"><b>Kandili u ndez</b><small>7 ditë</small></span>`, ms: 1800 });
        paint(); medalCheck();
      }
    },{signal:ctrl.signal});
  }

  /* =====================================================================
     KARTAT: detyrat, seria
     ===================================================================== */
  function streakHtml() {
    const st = streakNow(), s = S().s, r = R();
    const next = [7, 30, 100].find((d) => d > st.n) || 100, shields = C().free() ? 0 : (C().inv("mbrojtja_serise") || 0);
    return `<div class="arg-sr"><i class="arg-sf">${flameSvg()}</i><span class="arg-sn"><b>${st.n}</b><small>${st.n === 1 ? "ditë" : "ditë rresht"}</small></span>
      <span class="arg-sm" aria-label="Pikat e serisë">${[7, 30, 100].map((d) => `<i class="${s.gifts[d] ? "on" : ""}" title="${d} ditë"><b>${d}</b></i>`).join("")}</span>
      ${shields > 0 ? `<span class="arg-sh" title="Mbrojtja e serisë">${shieldSvg()}<b>${shields}</b></span>` : ""}</div>
      ${st.n ? "" : `<p class="arg-sx">Seria fillon me detyrën e parë të ditës.</p>`}`;
  }
  function cardInner() {
    const q = quests(), n = qDone(), r = R(), cnt = q.ids.length;
    return `<header class="arg-qh"><b>Detyrat e ditës</b><span class="arg-qn${n >= cnt ? " all" : ""}">${n}/${cnt}</span></header>
      <ul class="arg-ql">${q.ids.map((id) => { const d = POOL.find((x) => x.id === id), ok = !!q.done[id]; return `<li class="${ok ? "ok" : ""}"><a href="${d.h}"><i class="arg-ck">${ok ? H.icon("check") : ""}</i><span>${esc(d.t)}</span>${r.detyra ? `<em>+${r.detyra}</em>` : ""}</a></li>`; }).join("")}</ul>
      <p class="arg-qf">${q.bonus ? "Bonusi i ditës u mor" : r.detyra_bonus ? `Bonus +${r.detyra_bonus} kur kryhen të tria` : "&nbsp;"}</p>${streakHtml()}`;
  }
  const card = () => (H ? `<section class="arg-q glass" data-ar-card>${cardInner()}</section>` : "");
  function refresh() {
    if (!H) return;
    $$("[data-ar-card]").forEach((e) => { e.innerHTML = cardInner(); });
    const hub = $(".arg-hub"); if (hub && hub.isConnected) hub.innerHTML = hubInner();
  }
  function notify() { try { refresh(); dispatchEvent(new CustomEvent("fs-arg")); } catch (e) { /* */ } }

  /* =====================================================================
     FAQET
     ===================================================================== */
  const back = (href, t) => `<header class="page-head"><a class="back-btn" href="${href}" aria-label="Kthehu">${H.icon("back")}</a><h1>${t}</h1>${C().chip()}</header>`;
  function medalTile(m, s) {
    const ok = !!s.m[m.id]; let cur = 0, goal = 1; try { [cur, goal] = m.ev(); } catch (e) { /* */ }
    return `<li class="arg-mt${ok ? " got" : ""} t-${m.t}">${medalSvg(m, !ok)}<b>${esc(m.name)}</b><small>${esc(m.goal)}</small>${ok ? "" : `<span class="arg-mp" aria-label="${Math.min(cur, goal)} nga ${goal}"><i style="width:${Math.round(Math.min(1, cur / goal) * 100)}%"></i></span><em>${Math.min(cur, goal)}/${goal}</em>`}</li>`;
  }
  async function medals() {
    await C().ensure(); medalCheck();
    const s = S(), got = MEDALS.filter((m) => s.m[m.id]);
    H.show(`${back("#/arritjet", "Medaljet")}<p class="arg-lead"><b>${got.length}</b> nga ${MEDALS.length} medalje</p>
      <ul class="arg-mg">${MEDALS.slice().sort((a, b) => (s.m[b.id] ? 1 : 0) - (s.m[a.id] ? 1 : 0) || 0).map((m) => medalTile(m, s)).join("")}</ul>`);
  }
  async function album(sub) {
    await C().ensure();
    const s = S();
    if (sub && /^\d{4}-\d\d$/.test(sub)) return albumMonth(sub);
    // muajt: ata ku ke mbledhur diçka + muaji i tanishëm
    const byM = {}; Object.keys(s.al).forEach((f) => { const ym = String(s.al[f]).slice(0, 7); byM[ym] = (byM[ym] || 0) + 1; });
    byM[curYm()] = byM[curYm()] || 0;
    const yms = Object.keys(byM).sort().reverse();
    H.show(`${back("#/arritjet", "Albumi i ikonave")}<p class="arg-lead"><b>${albumN()}</b> ikona · <b>${albumMonths()}</b> ${albumMonths() === 1 ? "muaj i plotë" : "muaj të plotë"}</p>
      <ul class="arg-am">${yms.map((ym) => `<li><a class="arg-mo${s.am[ym] ? " full" : ""}" href="#/albumi/${ym}" data-ym="${ym}"><span class="arg-mo-n"><b>${esc(ymName(ym))}</b><small>${byM[ym]} <span data-tot>/ …</span></small></span><span class="arg-mp"><i style="width:0"></i></span>${s.am[ym] ? `<i class="arg-mo-ok">${H.icon("check")}</i>` : ""}</a></li>`).join("")}</ul>
      <a class="btn arg-more" href="#/ikona">${H.icon("image")}<span>Ikona e ditës</span></a>`);
    const root = H.pane();
    for (const ym of yms) {   // totalet ngarkohen një nga një (cache e vogël te app.js)
      try {
        const set = await monthSet(ym), a = $(`[data-ym="${ym}"]`, root); if (!a) return;
        const have = set.filter((x) => s.al[x.file]).length;
        $("[data-tot]", a).textContent = "/ " + set.length;
        $(".arg-mp i", a).style.width = (set.length ? Math.round(have / set.length * 100) : 0) + "%";
        albumCheck(ym);
      } catch (e) { /* */ }
    }
  }
  async function albumMonth(ym) {
    const s = S();
    H.show(`${back("#/albumi", esc(ymName(ym)))}<div class="icv-wait"><span class="icv-spin"></span></div>`);
    const set = await monthSet(ym);
    if (!location.hash.startsWith("#/albumi")) return;
    const have = set.filter((x) => s.al[x.file]).length;
    H.show(`${back("#/albumi", esc(ymName(ym)))}<p class="arg-lead"><b>${have}</b> nga ${set.length}${S().am[ym] ? ` · <span class="arg-ok">muaj i plotë</span>` : ""}</p>
      ${set.length ? `<ul class="arg-cards">${set.map((x) => { const got = !!s.al[x.file]; return `<li><button type="button" class="arg-cd${got ? " got" : ""}" data-day="${x.day}" aria-label="${esc(x.im.shenjtori || x.im.title || x.day)}">${got ? `<span class="arg-cd-i" data-ic="${esc(x.file)}"></span>` : `<span class="arg-cd-i empty"></span>`}<small>${+x.day.slice(8)} ${esc(MUAJ[+x.day.slice(5, 7) - 1].slice(0, 3).toLowerCase())}</small></button></li>`; }).join("")}</ul>` : `<p class="arg-lead">Asnjë ikonë këtë muaj.</p>`}`);
    const root = H.pane();
    H.hydrateIcons(root);
    root.addEventListener("click", (e) => { const b = e.target.closest("[data-day]"); if (b && H.viewIcon) { H.haptic(10); H.viewIcon(b.dataset.day); } });
    albumCheck(ym);
  }
  function hubInner() {
    const s = S(), got = MEDALS.filter((m) => s.m[m.id]).sort((a, b) => s.m[b.id] - s.m[a.id]);
    const bal = C().balText();
    return `<section class="cn-hero glass arg-hero"><div class="cn-big">${C().coin("xl")}<b data-cn-bal>${bal}</b></div><small>monedha ari</small>
        <div class="arg-hb"><a class="btn primary" href="#/dyqani">${C().coin()}<span>Dyqani</span></a><a class="btn" href="#/monedhat">${H.icon("list")}<span>Historiku</span></a></div></section>
      <h2 class="hub-h">Sot</h2><section class="arg-q glass" data-ar-card>${cardInner()}</section>
      <h2 class="hub-h">Medaljet<a class="arg-all" href="#/medaljet">${got.length}/${MEDALS.length} ›</a></h2>
      <a class="arg-mrow glass" href="#/medaljet">${got.length ? got.slice(0, 6).map((m) => medalSvg(m, false)).join("") : `<span class="arg-none">Medaljet e para vijnë me veprat e para</span>`}</a>
      <h2 class="hub-h">Albumi i ikonave<a class="arg-all" href="#/albumi">${albumN()} ›</a></h2>
      <a class="arg-alb glass" href="#/albumi">${H.icon("image")}<span><b>${albumN()} ikona të mbledhura</b><small>${albumMonths()} ${albumMonths() === 1 ? "muaj i plotë" : "muaj të plotë"}</small></span><i aria-hidden="true">›</i></a>`;
  }
  async function hub() {
    await C().ensure(); quests(); medalCheck();
    H.show(`${back("#/profili", "Arritjet e mia")}<div class="arg-hub">${hubInner()}</div>`);
  }

  /* ---------- nisja ---------- */
  function init(host) {
    H = host;
    mountDefs();
    document.addEventListener("click", async (e) => {   // temat ekskluzive: blihen kur zgjidhen për herë të parë
      const b = e.target.closest("[data-th]");
      if (!b || !THEMES[b.dataset.th] || !themeLocked(b.dataset.th)) return;
      e.preventDefault(); e.stopImmediatePropagation();
      const id = THEMES[b.dataset.th];
      if (await purchase(id)) {
        const set = $$("[data-th]").filter((x) => x.dataset.th === b.dataset.th);
        set.forEach((x) => { const m = $(".arg-tm", x); if (m) m.outerHTML = themeMark(b.dataset.th); });
        b.click();
      }
    }, true);
    const go = () => { try { applyFx(); quests(); medalCheck(); notify(); dwell(); } catch (e) { console.warn("[arg]", e); } };
    C().ensure().then(go);
    addEventListener("hashchange", () => { applyFx(); dwell(); });
    addEventListener("fs-coins", () => { applyFx(); });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { try { quests(); notify(); dwell(); } catch (e) { /* */ } } });
  }

  window.FSArg = { init, on, act, icon, card, hub, medals, album, shopHtml, shopBind, themeMark, mountQiri, candleSkin, applyFx, notify, medalsList: () => MEDALS, state: () => S() };
})();
