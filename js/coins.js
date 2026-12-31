/* Fjala e Shenjtë · Monedhat e arit
   Çmimet dhe shpërblimet jetojnë te data/dyqani.json (autori i ndryshon nga Admin › Dyqani; pa APK të re).
   Portofoli ruhet për çdo profil: fs.coins.<pid> = { bal, inv: { qiri_thjeshte, qiri_premium, ikona }, log[30], day }.
   Autori (authorOK) nuk paguan kurrë: gjithçka është falas e pa limit. */
(() => {
  "use strict";
  // ---- parazgjedhjet (kopja e brendshme; data/dyqani.json dhe Admin i mbivendosin) ----
  const DEF = {
    prices: { qiri_thjeshte: 5, qiri_premium: 8, ikona: 10, mbrojtja_serise: 12, qiri_pashke: 25, qiri_lindja: 25, kandili: 40, tema_kremtimi: 60, tema_mesnate: 60, tema_porfiri: 60, korniza_ari: 35, korniza_bizant: 45 },
    rewards: { start: 30, dhurata: 10, loje_pergjigje: 1, loje_mbarim: 3, loje_yll: 2, loje_max: 100, lexim: 4, kathizma: 4, kanuni: 4, lexim_max: 40, rruga: 3, kungimi: 50, detyra: 2, detyra_bonus: 15, seria_7: 20, seria_30: 60, seria_100: 150, medalje_bronz: 3, medalje_argjend: 6, medalje_ar: 12, albumi_muaji: 25 },
    discount: { percent: 0, from: "", to: "" },   // ulje për gjithçka: përqindje 0–100, me data fillimi/mbarimi (bosh = pa kufi)
    sale: {},   // ofertë për një send: { qiri_premium: { price: 4, from: "2026-12-25", to: "2026-12-26" } }
  };
  const LABELS = {
    prices: { qiri_thjeshte: "Qiri i thjeshtë", qiri_premium: "Qiri premium", ikona: "Shkarkim ikone", mbrojtja_serise: "Mbrojtja e serisë", qiri_pashke: "Qiri i Pashkës", qiri_lindja: "Qiri i Krishtlindjes", kandili: "Kandili i ikonës", tema_kremtimi: "Ngjyrat: Kremtimi", tema_mesnate: "Ngjyrat: Mesnata e Kishës", tema_porfiri: "Ngjyrat: Porfiri", korniza_ari: "Kornizë e artë", korniza_bizant: "Kornizë bizantine" },
    rewards: { start: "Monedha fillestare", dhurata: "Dhuratë e ditës", loje_pergjigje: "Lojë: përgjigje e saktë", loje_mbarim: "Lojë: mbarimi", loje_yll: "Lojë: çdo yll",
      loje_max: "Lojëra: maksimumi në ditë", lexim: "Lexim i plotë i një shërbese", kathizma: "Kathizma", kanuni: "Lutja e mëngjesit ose e mbrëmjes", lexim_max: "Lexime: maksimumi në ditë", rruga: "Hap i «Rruga ime»", kungimi: "Kungimi", detyra: "Detyrë e ditës (çdo një)", detyra_bonus: "Bonus: të tria detyrat", seria_7: "Seria: 7 ditë", seria_30: "Seria: 30 ditë", seria_100: "Seria: 100 ditë", medalje_bronz: "Medalje bronzi", medalje_argjend: "Medalje argjendi", medalje_ar: "Medalje ari", albumi_muaji: "Albumi: muaji i plotë" },
  };
  const ITEMS = { qiri_thjeshte: "Qiri i thjeshtë", qiri_premium: "Qiri premium", ikona: "Shkarkim ikone", mbrojtja_serise: "Mbrojtja e serisë" };   // sende që harxhohen (inventar)
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const intOK = (v) => Number.isInteger(v) && v >= 0 && v <= 1000;
  let CFG = clone(DEF), H = null, _w = null, _pid = null;

  const dateOK = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
  const merge = (src) => {
    const o = clone(DEF);
    if (src && typeof src === "object") {
      ["prices", "rewards"].forEach((g) => { const s = src[g]; if (s && typeof s === "object") Object.keys(o[g]).forEach((k) => { if (intOK(s[k])) o[g][k] = s[k]; }); });
      const d = src.discount;
      if (d && typeof d === "object") { if (Number.isInteger(d.percent) && d.percent >= 0 && d.percent <= 100) o.discount.percent = d.percent; o.discount.from = dateOK(d.from) ? d.from : ""; o.discount.to = dateOK(d.to) ? d.to : ""; }
      const sl = src.sale;
      if (sl && typeof sl === "object") Object.keys(o.prices).forEach((k) => { const s = sl[k]; if (s && typeof s === "object" && intOK(s.price)) o.sale[k] = { price: s.price, from: dateOK(s.from) ? s.from : "", to: dateOK(s.to) ? s.to : "" }; });
    }
    CFG = o;
  };
  let ensureP = null;
  const ensure = () => { if (!H || !H.load) return Promise.resolve(); return (ensureP = H.load("dyqani").then((d) => merge(d)).catch(() => {})); };

  const isoDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const free = () => { try { return !!(H && H.author && H.author()); } catch (e) { return false; } };
  // Dhurata e Krishtlindjes: 25 dhjetor 2026, ora 00:00–24:00 në Shqipëri.
  // Nuk ndryshon privilegjet e autorit, çmimet bazë, monedhat apo inventarin.
  const CHRISTMAS_FROM = Date.parse("2026-12-25T00:00:00+01:00"), CHRISTMAS_TO = Date.parse("2026-12-26T00:00:00+01:00");
  const NEWYEAR_FROM = Date.parse("2027-01-01T00:00:00+01:00"), NEWYEAR_TO = Date.parse("2027-01-03T00:00:00+01:00");
  const newYearFree = (at = Date.now()) => at >= NEWYEAR_FROM && at < NEWYEAR_TO;
  const holidayFree = (at = Date.now()) => (at >= CHRISTMAS_FROM && at < CHRISTMAS_TO) || newYearFree(at);
  const holidayHtml = () => newYearFree() ? '<section class="cn-hero glass cn-xmas" role="status"><h2>Gëzuar Vitin e Ri 2027!</h2><p>Me urimet më të përzemërta për një vit të bekuar, për 1 dhe 2 janar, qirinjtë, ikonat dhe gjithçka në dyqan janë falas.</p><b>Gëzuar dhe për shumë vjet!</b><div class="arg-hb"><a class="btn primary" href="#/lutja">Ndiz një qiri</a><a class="btn" href="#/ikona">Shkarko ikona</a></div></section>' : holidayFree() ? '<section class="cn-hero glass cn-xmas" role="status"><h2>Krishti lind, lavdërojeni!</h2><p>Drita e Lindjes së Zotit tonë Jisu Krisht ndriçoftë zemrat dhe vatrat tuaja. Sot, për 24 orë, qirinjtë, ikonat dhe gjithçka në dyqan janë falas.</p><b>Gëzuar Krishtlindjet!</b><div class="arg-hb"><a class="btn primary" href="#/lutja">Ndiz një qiri</a><a class="btn" href="#/ikona">Shkarko ikona</a></div></section>' : "";
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- portofoli ---------- */
  const K = () => "coins." + H.pid();
  function save() { H.store.set(K(), _w); }
  function W() {
    const id = H.pid();
    if (_w && _pid === id) { if (_w.day.d !== isoDay()) { _w.day = { d: isoDay(), game: 0, read: 0, done: {} }; save(); } return _w; }
    let w = H.store.get(K(), null), fresh = false;
    if (!w || typeof w !== "object" || Array.isArray(w)) { w = { bal: CFG.rewards.start, inv: {}, log: [], day: {} }; w.log.push({ t: Date.now(), a: w.bal, w: "Mirëseardhje" }); fresh = true; }
    w.bal = Math.max(0, Math.round(+w.bal || 0));
    w.inv = Object.assign({ qiri_thjeshte: 0, qiri_premium: 0, ikona: 0, mbrojtja_serise: 0 }, w.inv && typeof w.inv === "object" ? w.inv : {});
    if (!w.own || typeof w.own !== "object" || Array.isArray(w.own)) w.own = {};   // sendet kozmetike të blera (të përhershme)
    if (!w.sel || typeof w.sel !== "object" || Array.isArray(w.sel)) w.sel = {};   // zgjedhjet aktive: korniza, stili i qiririt
    w.log = Array.isArray(w.log) ? w.log : [];
    if (!w.day || typeof w.day !== "object" || w.day.d !== isoDay()) w.day = { d: isoDay(), game: 0, read: 0, done: {} };
    w.day.done = w.day.done || {};
    _w = w; _pid = id; if (fresh) save();
    return w;
  }
  const bal = () => (H ? W().bal : 0);
  const inv = (k) => (free() ? Infinity : H ? W().inv[k] || 0 : 0);
  // çmimi aktual: oferta e sendit, ose ulja e përgjithshme, brenda datave; 0 = falas
  const live = (o) => { const t = isoDay(); return !(o.from && t < o.from) && !(o.to && t > o.to); };
  function priceInfo(k) {
    const base = CFG.prices[k] || 0, s = CFG.sale[k], d = CFG.discount;
    let eff = base;
    if (holidayFree()) eff = 0;
    else if (s && live(s)) eff = Math.min(base, s.price);
    else if (d.percent > 0 && live(d)) eff = Math.round(base * (100 - d.percent) / 100);
    return { base, eff, pct: base > 0 && eff < base ? Math.round((1 - eff / base) * 100) : 0 };
  }
  const price = (k) => priceInfo(k).eff;
  const balText = () => (free() ? "∞" : String(bal()));
  const invText = (k) => (free() ? "∞" : H ? String(W().inv[k] || 0) : "0");

  /* ---------- monedha SVG ---------- */
  function mountSym() {
    if (document.getElementById("cn-sym")) return;
    const d = document.createElement("div");
    d.id = "cn-sym"; d.setAttribute("aria-hidden", "true"); d.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
    // monedha bizantine (solidus): buzë me rruaza, kryqi mbi shkallë; e madhja ka dy faqe (IC XC NIKA · krismoni me Α Ω)
    const G = 'fill="url(#cn-e)" stroke="#6b430a"', T = (x, y, s) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Cinzel, Georgia, serif" font-weight="700" font-size="13" ${G} stroke-width=".45">${s}</text>`;
    const face = `<circle cx="50" cy="50" r="49" fill="url(#cn-r)"/><circle cx="50" cy="50" r="47.6" fill="none" stroke="#fff6cf" stroke-opacity=".7" stroke-width=".9"/>
      <circle cx="50" cy="50" r="43.6" fill="url(#cn-g)" stroke="#7a4e0c" stroke-width="1"/>
      <circle cx="50" cy="50" r="40.2" fill="none" stroke="#7a4e0c" stroke-width="3.6" stroke-linecap="round" stroke-dasharray="0 5.05" pathLength="252.5"/>
      <circle cx="49.7" cy="49.6" r="40.2" fill="none" stroke="#ffe9a4" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="0 5.05" pathLength="252.5"/>
      <circle cx="50" cy="50" r="36.4" fill="none" stroke="#8a5a12" stroke-opacity=".75" stroke-width=".9"/><circle cx="50" cy="50" r="35.6" fill="none" stroke="#fff3bd" stroke-opacity=".6" stroke-width=".6"/>`;
    const gloss = `<path d="M13 45A37.6 37.6 0 0 1 58 13.4C40 18 24 28 13 45Z" fill="#fffbe2" fill-opacity=".34"/>`;
    d.innerHTML = `<svg width="0" height="0"><defs>
      <radialGradient id="cn-g" cx=".34" cy=".26" r=".92"><stop offset="0" stop-color="#fff0b4"/><stop offset=".3" stop-color="#f4cb5a"/><stop offset=".68" stop-color="#d29a28"/><stop offset="1" stop-color="#8f5c10"/></radialGradient>
      <linearGradient id="cn-r" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#fff2bd"/><stop offset=".3" stop-color="#e6b445"/><stop offset=".52" stop-color="#ffe695"/><stop offset=".74" stop-color="#a86f15"/><stop offset="1" stop-color="#6d430a"/></linearGradient>
      <linearGradient id="cn-e" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#fff8d6"/><stop offset=".5" stop-color="#f0c65a"/><stop offset="1" stop-color="#b57a1a"/></linearGradient>
      <symbol id="cn-coin" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11.4" fill="url(#cn-r)" stroke="#6b430a" stroke-width=".7"/><circle cx="12" cy="12" r="9.2" fill="url(#cn-g)" stroke="#8a5a12" stroke-width=".7"/>
        <path d="M12 6.2v10.4M8.5 9.9h7M8.4 17h7.2" stroke="#6b430a" stroke-width="2.3" stroke-linecap="round" fill="none"/>
        <path d="M11.8 6v10.4M8.4 9.7h6.9M8.3 16.8h7.1" stroke="#fff1b8" stroke-width="1.15" stroke-linecap="round" fill="none"/>
        <path d="M4.6 9.4A7.9 7.9 0 0 1 10.6 4.2" stroke="#fffbe0" stroke-opacity=".85" stroke-width="1.1" stroke-linecap="round" fill="none"/></symbol>
      <symbol id="cn-xl" viewBox="0 0 100 100">${face}
        <path d="M47 21h6l-1.2 17.4L69 37v6.6l-17.2-1.4L53 67.6h-6l1.2-25.4L31 43.600V37l17.200 1.400Z" ${G} stroke-width="1" stroke-linejoin="round"/>
        <path d="M41 68.200h18v3.800H41zM36.500 72h27v3.800h-27z" ${G} stroke-width=".8" stroke-linejoin="round"/>
        ${T(37, 33, "IC")}${T(63.5, 33, "XC")}${T(35, 60, "NI")}${T(65, 60, "KA")}${gloss}</symbol>
      <symbol id="cn-bk" viewBox="0 0 100 100">${face}
        <path d="M33.500 34 66.500 70M66.500 34 33.500 70" stroke="#6b430a" stroke-width="6.400" stroke-linecap="round"/><path d="M33.500 34 66.500 70M66.500 34 33.500 70" stroke="url(#cn-e)" stroke-width="4.600" stroke-linecap="round"/>
        <path d="M50 77V23.500h6.500a9.200 9.200 0 0 1 0 18.400H50" stroke="#6b430a" stroke-width="6.400" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M50 77V23.500h6.500a9.200 9.200 0 0 1 0 18.400H50" stroke="#f7d977" stroke-width="4.600" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        ${T(27, 56, "Α")}${T(73.5, 56, "Ω")}${gloss}</symbol></defs></svg>`;
    document.body.appendChild(d);
  }
  const coin = (cls) => (cls === "big" || cls === "xl" ? coin3d(cls) : `<svg class="cn-c${cls ? " " + cls : ""}" aria-hidden="true" focusable="false"><use href="#cn-coin"/></svg>`);
  // monedha e madhe në tri përmasa: dy faqe dhe trashësi; prekja e kthen
  const coin3d = (cls) => `<span class="cn-3d ${cls}" aria-hidden="true"><span class="cn-3t"><span class="cn-3i">${[-3, -2, -1, 0, 1, 2, 3].map((z) => `<i style="--z:${z}"></i>`).join("")}<svg class="f"><use href="#cn-xl"/></svg><svg class="b"><use href="#cn-bk"/></svg></span></span></span>`;
  document.addEventListener("click", (e) => { const c = e.target.closest && e.target.closest(".cn-3d"); if (!c) return; const t = c.firstElementChild, r = (+c.dataset.r || 0) + 180; c.dataset.r = r; t.style.transform = `rotateY(${r}deg)`; try { H.haptic(8); } catch (x) { /* */ } });
  const chip = (o) => { o = o || {}; const t = o.tag || "a"; return `<${t} class="cn-chip${o.cls ? " " + o.cls : ""}"${t === "a" ? ' href="#/arritjet"' : ""} aria-label="Arritjet e mia">${coin()}<b data-cn-bal>${balText()}</b></${t}>`; };
  const priceChip = (k) => {
    if (free()) return `<span class="cn-pr">Falas</span>`;
    const p = priceInfo(k);
    if (!p.eff) return `<span class="cn-pr">${p.base ? `<s class="cn-old">${p.base}</s> ` : ""}Falas</span>`;
    return `<span class="cn-pr">${p.pct ? `<s class="cn-old">${p.base}</s>` : ""}${coin()}<b>${p.eff}</b>${p.pct ? `<em class="cn-off">−${p.pct}%</em>` : ""}</span>`;
  };
  const preview = (k) => (k === "ikona" ? "" : k === "mbrojtja_serise" ? `<svg class="cn-sh" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 20 5.6v6c0 4.7-3.2 8.2-8 10-4.8-1.8-8-5.3-8-10v-6z" fill="#e6c25f" stroke="#7d5210" stroke-width="1.2"/><path d="M12 7v9M8.6 10.2h6.8" stroke="#6e460c" stroke-width="1.6" stroke-linecap="round"/></svg>` : `<i class="cn-cp ${k === "qiri_premium" ? "pm" : "sm"}" aria-hidden="true"><u></u></i>`);
  const invChip = (k) => `<span class="cn-inv-n" data-cn-inv="${k}">×${invText(k)}</span>`;

  function count(e) {
    const to = balText(), a = parseInt(e.textContent, 10), b = parseInt(to, 10);
    cancelAnimationFrame(e._cn || 0);
    if (!(a >= 0) || !(b >= 0) || a === b || reduced() || !e.getClientRects().length) { e.textContent = to; return; }
    const t0 = performance.now(), ms = Math.min(1100, 420 + Math.abs(b - a) * 22);
    const f = (t) => { const p = Math.min(1, Math.max(0, (t - t0) / ms)); e.textContent = String(Math.round(a + (b - a) * (1 - Math.pow(1 - p, 3)))); if (p < 1) e._cn = requestAnimationFrame(f); };
    e._cn = requestAnimationFrame(f);
  }
  // monedhat fluturojnë nga njoftimi te numri i monedhave (ose shpërndahen rreth tij, kur numri s'duket)
  function fly(from, n) {
    if (reduced() || !from.animate) return;
    const lite = document.documentElement.classList.contains("lite"), N = Math.min(lite ? 4 : 9, Math.max(3, n | 0)), a = from.getBoundingClientRect();
    const chip = [...document.querySelectorAll(".cn-chip, .cn-big")].find((c) => { const r = c.getBoundingClientRect(); return r.width && r.top >= 0 && r.bottom < innerHeight; }), to = chip && chip.getBoundingClientRect();
    const x0 = a.left + 24, y0 = a.top + a.height / 2;
    for (let i = 0; i < N; i++) {
      const s = document.createElement("span"); s.className = "cn-fly"; s.innerHTML = coin(); s.style.left = x0 + "px"; s.style.top = y0 + "px"; document.body.appendChild(s);
      const sx = (Math.random() - 0.4) * 130, sy = -40 - Math.random() * 80, ex = to ? to.left + 18 - x0 : sx * 1.5, ey = to ? to.top + to.height / 2 - y0 : sy + 90, rot = 360 + Math.random() * 360;
      const an = s.animate([{ transform: "translate(0,0) scale(.3) rotateY(0deg)", opacity: 0 }, { transform: `translate(${sx}px,${sy}px) scale(1.15) rotateY(${rot * 0.5}deg)`, opacity: 1, offset: 0.38, easing: "cubic-bezier(.5,0,.75,.4)" },
        { transform: `translate(${ex}px,${ey}px) scale(${to ? 0.7 : 0.9}) rotateY(${rot}deg)`, opacity: to ? 1 : 0 }], { duration: 900 + i * 45, delay: 120 + i * 40, easing: "cubic-bezier(.15,.8,.35,1)", fill: "both" });
      an.onfinish = an.oncancel = () => { s.remove(); if (to && i === N - 1) pulse(); };
    }
  }

  function sync() {
    try {
      document.querySelectorAll("[data-cn-bal]").forEach(count);
      document.querySelectorAll("[data-cn-inv]").forEach((e) => { e.textContent = "×" + invText(e.dataset.cnInv); });
      dispatchEvent(new CustomEvent("fs-coins"));
    } catch (e) { /* */ }
  }

  /* ---------- animacioni i fitimit ---------- */
  function pop(text, long) {
    try {
      document.querySelectorAll(".cn-pop").forEach((e) => e.remove());
      const e = document.createElement("div");
      e.className = "cn-pop" + (long ? " long" : ""); e.setAttribute("role", "status"); e.setAttribute("lang", "sq");
      e.innerHTML = `${coin()}<span>${H.esc(text)}</span>`;
      document.body.appendChild(e);
      const m = /\+(\d+)\s*$/.exec(text); if (m) fly(e, +m[1]);
      setTimeout(() => e.remove(), long ? 3200 : 2000);
    } catch (e) { /* */ }
  }
  const pulse = () => { if (reduced()) return; document.querySelectorAll(".cn-chip").forEach((c) => { c.classList.remove("hit"); void c.offsetWidth; c.classList.add("hit"); }); };

  /* ---------- fitimi dhe shpenzimi ---------- */
  function credit(n, why, agg) {
    n = Math.round(n); if (!(n > 0)) return 0;
    const w = W(), t = Date.now();
    w.bal += n;
    const e = agg && w.log.find((x) => x.g === agg && x.d === isoDay());
    if (e) { e.a += n; e.t = t; } else w.log.unshift(Object.assign({ t, a: n, w: why }, agg ? { g: agg, d: isoDay() } : {}));
    w.log.sort((a, b) => b.t - a.t); w.log = w.log.slice(0, 30);
    save(); sync(); pulse();
    return n;
  }
  /* cat: "game" (kufi ditor), "read" (një herë për id, kufi ditor), "once" (një herë për id)  */
  function earn(cat, id, amt, why, quiet) {
    if (!H) return 0;
    const w = W(), R = CFG.rewards;
    try { if (window.FSArg && cat !== "game") FSArg.on(cat, id); } catch (x) { /* */ }   // detyrat e medaljet ndjekin veprimin, edhe kur shpërblimi është plotësuar
    amt = Math.round(amt); if (!(amt > 0)) return 0;
    if (cat === "game") {
      amt = Math.min(amt, Math.max(0, R.loje_max - w.day.game)); if (amt <= 0) return 0;
      w.day.game += amt;
      const n = credit(amt, why || "Lojëra", "loje");
      if (n && !quiet) pop("+" + n);
      return n;
    }
    const dk = (cat === "read" ? "r:" : "o:") + id;
    if (w.day.done[dk]) return 0;
    if (cat === "read") { amt = Math.min(amt, Math.max(0, R.lexim_max - w.day.read)); if (amt <= 0) return 0; w.day.read += amt; }
    w.day.done[dk] = 1;
    const n = credit(amt, why);
    if (n && !quiet) pop((why ? why + " · " : "") + "+" + n, cat === "once" && n >= 20);
    return n;
  }
  const readEarn = (id, why, kind) => earn("read", id, CFG.rewards[kind] != null ? CFG.rewards[kind] : CFG.rewards.lexim, why || "Lexim");
  const wayEarn = (id, label) => earn("once", "way:" + id, CFG.rewards.rruga, label || "Rruga ime");
  const communion = () => earn("once", "kungimi", CFG.rewards.kungimi, "Kungimi");
  const gameAnswer = () => earn("game", null, CFG.rewards.loje_pergjigje, "Lojëra", true);
  const gameFinish = (stars) => { try { if (window.FSArg) FSArg.act("loje"); } catch (x) { /* */ } return earn("game", null, CFG.rewards.loje_mbarim + Math.max(0, stars | 0) * CFG.rewards.loje_yll, "Lojëra"); };
  function gift() {
    if (!H) return;
    const w = W(); if (w.day.gift) return;
    w.day.gift = true; save();
    const n = credit(CFG.rewards.dhurata, "Dhuratë e ditës");
    if (n) { pop("Dhuratë e ditës · +" + n, true); try { H.haptic([20, 40, 20]); } catch (e) { /* */ } }
  }

  /* ---------- fletët ---------- */
  function sheet(inner, cls) {
    document.querySelectorAll(".cn-sheet").forEach((e) => e.remove());
    const el = document.createElement("div");
    el.className = "sheet update-sheet cn-sheet" + (cls ? " " + cls : ""); el.setAttribute("lang", "sq");
    el.innerHTML = `<div class="sheet-card update-card glass cn-card" role="dialog" aria-modal="true">${inner}</div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("open"));
    const close = () => { el.classList.remove("open"); setTimeout(() => el.remove(), 260); };
    el.addEventListener("click", (e) => { if (e.target === el) el.dispatchEvent(new CustomEvent("cn-dismiss")); });
    return { el, close };
  }
  const listTxt = (m) => Object.keys(m).map((k) => (m[k] > 1 ? m[k] + " × " : "") + ITEMS[k].toLowerCase()).join(" + ");

  /* paguan me inventarin; kur mungon, ofron blerjen me monedha; kur s'ka monedha, tregon si fitohen. Kthen true kur lejohet. */
  async function take(map) {
    if (!H) return true;
    await ensure();
    if (free()) return true;
    map = Object.keys(map).filter((k) => price(k) > 0).reduce((o, k) => { o[k] = map[k]; return o; }, {});   // çmim 0 = falas: pa inventar
    if (!Object.keys(map).length) return true;
    const w = W(), short = {}; let cost = 0;
    Object.keys(map).forEach((k) => { const d = map[k] - (w.inv[k] || 0); if (d > 0) { short[k] = d; cost += d * price(k); } });
    const use = () => { Object.keys(map).forEach((k) => { w.inv[k] = Math.max(0, (w.inv[k] || 0) - map[k]); }); save(); sync(); };
    if (!Object.keys(short).length || cost === 0) { use(); return true; }
    return new Promise((resolve) => {
      let done = false, S;
      const fin = (v) => { if (done) return; done = true; S.close(); resolve(v); };
      const onlyIc = Object.keys(map).length === 1 && map.ikona;
      if (w.bal >= cost && onlyIc) {
        S = sheet(`<div class="cn-ic">${H.icon("download")}</div><h2>Shkarko ikonën</h2>
          <p class="cn-sub">Ke ${coin()}<b>${w.bal}</b> monedha</p>
          <button class="btn primary upd-go" data-a="buy">${coin()}<span>Shkarko · ${cost}</span></button>
          <button class="btn upd-later" data-a="no">Më vonë</button>`);
      } else if (w.bal >= cost) {
        S = sheet(`<div class="cn-ic">${coin("big")}</div><h2>Nuk ke ${H.esc(listTxt(short))}</h2>
          <p class="cn-sub">Ke ${coin()}<b>${w.bal}</b> monedha</p>
          <button class="btn primary upd-go" data-a="buy">${coin()}<span>Bli · ${cost}</span></button>
          <a class="btn upd-later" href="#/dyqani" data-a="nav">Dyqani</a>
          <button class="btn upd-later" data-a="no">Më vonë</button>`);
      } else {
        S = sheet(`<div class="cn-ic">${coin("big")}</div><h2>Të duhen ${cost} monedha</h2>
          <p class="cn-sub">Ke ${coin()}<b>${w.bal}</b> · të mungojnë ${cost - w.bal}</p>
          <div class="cn-ways">
            <a class="cn-way" href="#/kuiz" data-a="nav">${H.icon("play")}<span>Luaj një lojë</span></a>
            <a class="cn-way" href="#/sherbesa-dites" data-a="nav">${H.icon("book")}<span>Lexo shërbesat e sotme</span></a>
            <a class="cn-way" href="#/monedhat" data-a="nav">${coin()}<span>Si fitohen monedhat</span></a>
          </div>
          <button class="btn upd-later" data-a="no">Mbyll</button>`);
      }
      S.el.addEventListener("cn-dismiss", () => fin(false));
      S.el.addEventListener("click", (e) => {
        const b = e.target.closest("[data-a]"); if (!b) return;
        const a = b.dataset.a;
        if (a === "buy") {
          if (Object.keys(map).every(k=>price(k)===0)) return fin(true);
          const current = Object.keys(short).reduce((n,k)=>n+short[k]*price(k),0);
          if (current!==cost) { H.toast("Çmimi ndryshoi. Provo përsëri."); return fin(false); }
          const w2 = W(); if (w2.bal < cost) return fin(false);
          w2.bal -= cost;
          Object.keys(short).forEach((k) => { w2.inv[k] = (w2.inv[k] || 0) + short[k]; });
          w2.log.unshift({ t: Date.now(), a: -cost, w: listTxt(short).replace(/^./, (c) => c.toUpperCase()) });
          w2.log = w2.log.slice(0, 30);
          use(); fin(true);
        } else fin(false);
      });
    });
  }
  function give(k, n) { const w = W(); w.inv[k] = (w.inv[k] || 0) + (n | 0); save(); sync(); }
  async function buy(k, n) {
    await ensure();
    if (!Object.hasOwn(ITEMS,k))return false;
    n = Math.max(1, Math.min(99, n | 0)); const w = W(), cost = price(k) * n;
    if (free()) return true;
    if (!price(k)) return true;
    if (w.bal < cost) return false;
    w.bal -= cost; w.inv[k] = (w.inv[k] || 0) + n;
    w.log.unshift({ t: Date.now(), a: -cost, w: (n > 1 ? n + " × " : "") + ITEMS[k] });
    w.log = w.log.slice(0, 30); save(); sync();
    return true;
  }

  /* ---------- sendet kozmetike (blihen një herë, mbahen përgjithmonë) dhe zgjedhjet aktive ---------- */
  const owned = (k) => (free() ? true : !!(H && W().own[k]));
  const owns = (k) => !!(H && W().own[k]);   // pronësia e vërtetë (autori i ka të gjitha falas, por blerja e tij shënohet njëlloj)
  const ownN = () => (H ? Object.keys(W().own).length : 0);
  async function buyOwn(k, maxPrice = Infinity) {
    await ensure();
    if (!Object.hasOwn(CFG.prices,k))return false;
    if (owns(k)) return true;
    const p = free() ? 0 : price(k), w = W();
    if (p > maxPrice || w.bal < p) return false;
    w.bal -= p; w.own[k] = Date.now();
    if (p) { w.log.unshift({ t: Date.now(), a: -p, w: LABELS.prices[k] || k }); w.log = w.log.slice(0, 30); }
    save(); sync();
    return true;
  }
  const sel = (g) => (H ? W().sel[g] || "" : "");
  function setSel(g, v) { const w = W(); if (v) w.sel[g] = v; else delete w.sel[g]; save(); sync(); }
  const has = (k) => (free() || (holidayFree() && Object.hasOwn(CFG.prices,k)) ? true : H ? (W().inv[k] || 0) > 0 : false);
  function use(k) { if (free() || (holidayFree() && Object.hasOwn(CFG.prices,k))) return true; const w = W(); if ((w.inv[k] || 0) < 1) return false; w.inv[k]--; save(); sync(); return true; }
  const grant = (n, why, agg) => credit(n, why, agg);   // shpërblim pa kufi ditor (detyra, seri, medalje); kush e thërret e njofton vetë

  /* ---------- faqet ---------- */
  const when = (t) => { const d = new Date(t), p = (x) => String(x).padStart(2, "0"); return d.toDateString() === new Date().toDateString() ? `Sot ${p(d.getHours())}:${p(d.getMinutes())}` : `${d.getDate()}.${p(d.getMonth() + 1)}`; };
  async function page() {
    await ensure();
    const w = W(), R = CFG.rewards, P = CFG.prices, f = free();
    const how = [["Dhuratë e ditës", R.dhurata, "çdo ditë"], ["Kungimi Hyjnor", R.kungimi, "një herë në ditë"], ["Lexim i plotë i një shërbese ose psalmi", R.lexim, `deri ${R.lexim_max} në ditë`], ["Kathizma", R.kathizma, "një herë në ditë"], ["Lutja e mëngjesit ose e mbrëmjes", R.kanuni, "një herë në ditë"],
      ["Hap i «Rruga ime»", R.rruga, "një herë në ditë"], ["Lojë: përgjigje e saktë", R.loje_pergjigje, `deri ${R.loje_max} në ditë`], ["Lojë: mbarimi", R.loje_mbarim, `+${R.loje_yll} për çdo yll`],
      ["Detyrat e ditës", R.detyra, `çdo detyrë · +${R.detyra_bonus} kur kryhen të tria`], ["Seria", R.seria_7, `+${R.seria_30} te 30 ditë · +${R.seria_100} te 100`], ["Medalje", R.medalje_bronz, `argjendi +${R.medalje_argjend} · ari +${R.medalje_ar}`], ["Albumi: muaji i plotë", R.albumi_muaji, "një herë për muaj"]];
    H.show(`<header class="page-head"><a class="back-btn" href="#/profili" aria-label="Kthehu">${H.icon("back")}</a><h1>Monedhat</h1></header>
      <section class="cn-hero glass"><div class="cn-big">${coin("xl")}<b data-cn-bal>${balText()}</b></div><small>monedha ari</small>
        <div class="cn-have">${Object.keys(ITEMS).filter((k) => k !== "ikona" || (W().inv.ikona || 0) > 0).map((k) => `<span>${H.icon(k === "ikona" ? "download" : "candle")}${H.esc(ITEMS[k])} ${invChip(k)}</span>`).join("")}</div>
        <div class="arg-hb"><a class="btn primary" href="#/dyqani">${coin()}<span>Dyqani</span></a><a class="btn" href="#/arritjet">${H.icon("check")}<span>Arritjet e mia</span></a></div>
        ${f ? `<p class="cn-note">Si autor, gjithçka është falas.</p>` : ""}</section>
      <h2 class="hub-h">Si fitohen</h2>
      <ul class="cn-how glass">${how.map((x) => `<li><span><b>${H.esc(x[0])}</b><small>${H.esc(x[2])}</small></span><em>+${x[1]}</em></li>`).join("")}</ul>
      <h2 class="hub-h">Çmimet</h2>
      <ul class="cn-how glass">${Object.keys(P).map((k) => `<li><span><b>${H.esc(LABELS.prices[k] || k)}</b></span><em class="cn-cost">${priceChip(k)}</em></li>`).join("")}</ul>
      <h2 class="hub-h">Historiku</h2>
      ${w.log.length ? `<ul class="cn-log glass">${w.log.slice().sort((a, b) => b.t - a.t).slice(0, 30).map((x) => `<li><span><b>${H.esc(x.w)}</b><small>${when(x.t)}</small></span><em class="${x.a < 0 ? "neg" : "pos"}">${x.a < 0 ? "−" : "+"}${Math.abs(x.a)}</em></li>`).join("")}</ul>` : `<p class="cn-note">Ende asgjë.</p>`}`);
  }
  let shopFn = null, shopAbort=null, shopRun=0;
  async function shop() {
    const run=++shopRun;await ensure();if(run!==shopRun || !/^#\/dyqani(?:$|\/)/.test(location.hash))return;
    if(shopAbort)shopAbort.abort();shopAbort=new AbortController();const signal=shopAbort.signal, buying=new Set();
    const f = free(), fest=holidayFree(), qty = { qiri_thjeshte: 1, qiri_premium: 1, ikona: 1, mbrojtja_serise: 1 };
    const rowsHtml = () => Object.keys(ITEMS).filter((k) => k !== "ikona").map((k) => `<li class="cn-row" data-k="${k}"><span class="cn-it${k === "ikona" || k === "mbrojtja_serise" ? "" : " cp"}">${k === "ikona" ? H.icon("download") : preview(k)}</span>
        <span class="cn-nm"><b>${H.esc(ITEMS[k])}</b><small>${priceChip(k)}${fest?" · Pa monedha":` · ke ${invChip(k)}`}</small></span>
        ${fest ? (k.startsWith("qiri_")?`<a class="btn primary cn-buy" href="#/lutja">Ndiz falas</a>`:`<small>Përdoret falas</small>`) : f ? "" : `<div class="cn-step"><button type="button" data-d="-1" aria-label="Pakëso">−</button><input inputmode="numeric" aria-label="Sasia" value="${qty[k]}"><button type="button" data-d="1" aria-label="Shto">+</button></div>
        <div class="cn-q">${[1, 5, 10].map((n) => `<button type="button" data-n="${n}">${n}</button>`).join("")}</div>
        <button class="btn primary cn-buy" type="button" data-buy>${coin()}<span></span></button>`}</li>`).join("");
    H.show(`<header class="page-head"><a class="back-btn" href="#/monedhat" aria-label="Kthehu">${H.icon("back")}</a><h1>Dyqani</h1>${chip({ cls: "head" })}</header>
      ${holidayHtml()}<ul class="cn-shop glass">${rowsHtml()}</ul>${window.FSArg ? FSArg.shopHtml() : ""}${f ? `<p class="cn-note">Si autor, gjithçka është falas e pa kufi.</p>` : ""}`);
    const root = H.pane();
    const paint = (li) => { const k = li.dataset.k, n = qty[k]; const b = li.querySelector("button.cn-buy"); if (!b) return; b.querySelector("span").textContent = price(k) ? `Bli ${n} · ${n * price(k)}` : "Falas"; b.disabled = !price(k) || buying.has(k); b.classList.toggle("short", n * price(k) > bal()); li.querySelectorAll("[data-n]").forEach((x) => x.setAttribute("aria-pressed", String(+x.dataset.n === n))); const i = li.querySelector("input"); if (i && document.activeElement !== i) i.value = n; };
    const all = () => root.querySelectorAll(".cn-row").forEach(paint);
    all();
    root.addEventListener("click", async (e) => {
      const li = e.target.closest(".cn-shop .cn-row"); if (!li || !/^#\/dyqani(?:$|\/)/.test(location.hash)) return; const k = li.dataset.k;if(!Object.hasOwn(qty,k))return;
      const d = e.target.closest("[data-d]"), q = e.target.closest("[data-n]");
      if (d) { qty[k] = Math.max(1, Math.min(99, qty[k] + +d.dataset.d)); paint(li); }
      else if (q) { qty[k] = +q.dataset.n; paint(li); }
      else if (e.target.closest("[data-buy]")) {
        if(buying.has(k))return;buying.add(k);paint(li);const n=qty[k];
        try { if (await buy(k, n)) { try { H.haptic([15, 30, 15]); } catch (x) { /* */ } H.toast(`U bë: ${n} × ${ITEMS[k].toLowerCase()}`); }
          else { const w = W(); await take({ [k]: (w.inv[k] || 0) + n }); } }
        finally{buying.delete(k);all();}
      }
    },{signal});
    root.addEventListener("input", (e) => { const i = e.target.closest(".cn-shop .cn-row input"); if (!i || !/^#\/dyqani(?:$|\/)/.test(location.hash)) return; const li = i.closest(".cn-row"); if(!Object.hasOwn(qty,li.dataset.k))return; qty[li.dataset.k] = Math.max(1, Math.min(99, parseInt(i.value, 10) || 1)); paint(li); },{signal});
    if (window.FSArg) FSArg.shopBind(root);
    if (shopFn) removeEventListener("fs-coins", shopFn);
    shopFn = all; addEventListener("fs-coins", all);
  }

  /* ---------- leximi: kur shkon deri në fund të një faqeje të gjatë leximi ---------- */
  const READ_RX = /^(sherbesa-dites|sherbesat|kendi-lutjes|kisha-lutjet|psaltiri|kathizma|kanuni|dhiata-re|leximet|dita|kungata|mujoret|liturgjia|tipikoja-ditet|lexime)(\/|$)/;
  let arrived = Date.now(), raf = 0;
  addEventListener("hashchange", () => { arrived = Date.now(); if(!/^#\/dyqani(?:$|\/)/.test(location.hash)){shopRun++;if(shopAbort)shopAbort.abort();if(shopFn)removeEventListener("fs-coins",shopFn);shopFn=null;} });
  function watchRead(e) {
    if (raf || !H) return;
    const t = e.target;
    raf = requestAnimationFrame(() => {
      raf = 0;
      try {
        const h = location.hash.replace(/^#\/?/, "").split("?")[0];
        if (!READ_RX.test(h) || /^kathizma\/?$/.test(h) || Date.now() - arrived < 12000) return;
        const el = t === document || t === document.documentElement || t === document.body ? document.scrollingElement : t;
        if (!(el instanceof Element) || el.scrollHeight - el.clientHeight < 600) return;
        if (el.scrollTop + el.clientHeight < el.scrollHeight - 140) return;
        readEarn(h);
      } catch (x) { /* */ }
    });
  }

  function init(host) {
    H = host;
    mountSym();
    addEventListener("scroll", watchRead, { capture: true, passive: true });
    ensure().then(() => { try { W(); sync(); } catch (e) { /* */ } });
    let festive=holidayFree();
    const updateFestive=()=>{const now=holidayFree();if(now===festive)return;festive=now;sync();dispatchEvent(new CustomEvent("fs-holiday"));if(/^#\/dyqani(?:$|\/)/.test(location.hash))shop();else if(/^#\/monedhat(?:$|\/)/.test(location.hash))page();};
    setInterval(updateFestive,15000);document.addEventListener("visibilitychange",updateFestive);
    const go = () => setTimeout(() => { try { gift(); } catch (e) { /* */ } }, 2500);
    if (document.visibilityState === "visible") go(); else document.addEventListener("visibilitychange", function f() { if (document.visibilityState === "visible") { document.removeEventListener("visibilitychange", f); go(); } });
  }

  window.FSCoins = {
    init, ensure, free, holidayFree, holidayHtml, bal, inv, price, take, buy, give, earn, owned, owns, ownN, buyOwn, sel, setSel, has, use, grant, pop, readEarn, wayEarn, communion, gameAnswer, gameFinish, gift, page, shop, sync,
    chip, coin, preview, priceChip, invChip, balText, labels: LABELS, priceInfo, defaults: DEF, merge, cfg: () => CFG, ITEMS, mountSym,
  };
})();
