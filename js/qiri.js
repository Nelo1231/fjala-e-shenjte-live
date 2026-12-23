/* Qiriri — kandilari me rërë: ndezja me qiri-ndezës, flaka e gjallë, drita mbi dyll, shkrirja dhe shuarja pas 24 orësh.
   Të dhënat janë ato të app.js (fs.candles.<pid> = [{ for, at, kind }]); qirinjtë e shuar mbahen 12 orë te
   fs.candlesOut.<pid> që të ndizen përsëri. Një canvas i vetëm vizaton flakët, dritën, shkëndijat dhe tymin;
   DOM-i mban vetëm trupat e qirinjve, kandilarin dhe formën. Animacioni ndalet kur faqja nuk shihet. */
(() => {
  "use strict";
  const MS = 24 * 3600e3, OUT_KEEP = 12 * 3600e3, OUT_MAX = 6, OUT_KEEP_ALL = 48 * 3600e3, OUT_ALL_MAX = 24, PER_TIER = 12;
  const WHY = ["Shëndet", "Udhëtim", "Provim", "Falënderim", "Paqe", "Familja"];
  const ROOT = document.documentElement;
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem("fs." + k)); return v == null ? d : v; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem("fs." + k, JSON.stringify(v)); } catch (e) { /* */ } };
  const reduced = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  const isLite = () => ROOT.classList.contains("lite");
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const KIND = (k) => (k === "fjetur" ? "fjetur" : "gjalle");
  // dy lloje qirinjsh: «s» i thjeshtë, «p» premium (qirinjtë e vjetër pa shenjë janë premium)
  const itemOf = (d) => (d === "s" ? "qiri_thjeshte" : "qiri_premium");
  const pay = (map) => (window.FSCoins ? FSCoins.take(map) : Promise.resolve(true));
  const dsgGet = (H) => (H.store.get("candleDesign." + H.pid, "s") === "p" ? "p" : "s");

  // zhurmë e butë me disa oktava: dridhja e flakës nuk përsëritet kurrë njësoj
  const PN = new Float32Array(1024);
  for (let i = 0; i < 1024; i++) PN[i] = Math.random();
  const vn = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), a = PN[i & 1023]; return a + (PN[(i + 1) & 1023] - a) * u; };
  const fbm = (x) => (vn(x) * 0.5 + vn(x * 2.07 + 19.3) * 0.3 + vn(x * 4.13 + 47.1) * 0.2) * 2 - 1;

  /* ---------- qirinjtë e shuar ---------- */
  function outAll(pid) {
    const now = Date.now(), l = get("candlesOut." + pid, []);
    return (Array.isArray(l) ? l : []).filter((c) => c && +c.at > 0 && now - (+c.out || +c.at + MS) < OUT_KEEP_ALL)
      .sort((a, b) => (+b.out || 0) - (+a.out || 0)).slice(0, OUT_ALL_MAX);
  }
  function outList(pid) {
    const now = Date.now();
    return outAll(pid).filter((c) => now - (+c.out || +c.at + MS) < OUT_KEEP).slice(0, OUT_MAX);
  }
  function spent(list, pid) {
    if (!Array.isArray(list) || !list.length || !pid) return;
    const l = outAll(pid);
    list.forEach((c) => { if (c && +c.at > 0 && !l.some((x) => x.at === +c.at)) { const o = { for: String(c.for || ""), at: +c.at, kind: KIND(c.kind), out: +c.at + MS }; if (c.d === "s") o.d = "s"; if (c.k) o.k = c.k; if (c.why) o.why = String(c.why); l.unshift(o); } });
    put("candlesOut." + pid, l.sort((a, b) => b.out - a.out).slice(0, OUT_ALL_MAX));
  }

  /* ---------- ditari: çdo qiri i ndezur shënohet te dita e tij (fs.candleLog.<pid> = { "VVVV-MM-DD": [[at, 0|1], …] }) ---------- */
  const pad2 = (n) => String(n).padStart(2, "0");
  const dkey = (t) => { const d = new Date(t); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); };
  function logOf(pid) { const l = get("candleLog." + pid, {}); return l && typeof l === "object" && !Array.isArray(l) ? l : {}; }
  function logAdd(pid, list) {
    if (!pid || !Array.isArray(list)) return;
    const l = logOf(pid); let ch = false;
    list.forEach((c) => {
      if (!c || !(+c.at > 0)) return;
      const k = dkey(+c.at), a = Array.isArray(l[k]) ? l[k] : (l[k] = []);
      if (!a.some((x) => x && x[0] === +c.at)) { const e = [+c.at, KIND(c.kind) === "fjetur" ? 1 : 0]; if (c.why) e.push(String(c.why)); a.push(e); ch = true; }
    });
    if (!ch) return;
    const lim = dkey(Date.now() - 500 * 86400e3);
    Object.keys(l).forEach((k) => { if (k < lim) delete l[k]; });
    put("candleLog." + pid, l);
  }
  function logStats(pid) {
    const l = logOf(pid), n = (k) => (Array.isArray(l[k]) ? l[k].length : 0), now = new Date();
    const day = (off) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - off); return d; };
    let streak = 0, off = n(dkey(day(0))) ? 0 : 1;
    while (n(dkey(day(off))) && streak < 4000) { streak++; off++; }
    const total = Object.keys(l).reduce((a, k) => a + n(k), 0), wc = {};
    Object.keys(l).forEach((k) => (Array.isArray(l[k]) ? l[k] : []).forEach((x) => { if (x && x[2]) wc[x[2]] = (wc[x[2]] || 0) + 1; }));
    const dow = (day(0).getDay() + 6) % 7;      // e hëna = 0
    const cells = [];
    for (let i = 28 + dow; i >= 0; i--) {
      const d = day(i), k = dkey(d), a = Array.isArray(l[k]) ? l[k] : [];
      cells.push({ d: d.getDate(), m: d.getMonth(), n: a.length, dead: a.length > 0 && a.every((x) => x && x[1] === 1), today: i === 0 });
    }
    for (let i = 1; i < 7 - dow; i++) cells.push({ f: true, d: day(-i).getDate() });
    return { today: n(dkey(now)), streak, total, cells, whys: Object.entries(wc).sort((a, b) => b[1] - a[1]) };
  }
  const MONTHS = ["janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor"];

  const labelW = (c) => label(c) + (c.why ? " · " + c.why : "");
  function setWhyRec(at, why) {
    const all = S.H.store.get("candles." + S.pid, []), c = all.find((x) => x && x.at === at);
    if (c) { if (why) c.why = why; else delete c.why; S.H.store.set("candles." + S.pid, all); S.H.sync(); }
    else { const out = outAll(S.pid), o = out.find((x) => x.at === at); if (!o) return; if (why) o.why = why; else delete o.why; put("candlesOut." + S.pid, out); }
    const l = logOf(S.pid), k = dkey(at), a = l[k];
    if (Array.isArray(a)) { const e = a.find((x) => x && x[0] === at); if (e) { e.length = 2; if (why) e.push(why); put("candleLog." + S.pid, l); } }
    renderLog();
  }
  const whyHTML = (cur) => WHY.map((w) => `<button type="button" class="qr-chip qr-wc" data-w="${w}" aria-pressed="${cur === w}">${w}</button>`).join("");
  /* ---------- përkujtimet: data e fjetjes për çdo emër (fs.candleMem.<pid> = { emri: "VVVV-MM-DD" }) ---------- */
  const isoOk = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || "") && !isNaN(new Date(v + "T12:00:00"));
  function memMap(H) {
    const dd = H.store.get("dipt.deadDates", {}), m = get("candleMem." + H.pid, {}), o = {};
    [dd, m].forEach((src) => { if (src && typeof src === "object") Object.keys(src).forEach((k) => { if (isoOk(src[k])) o[k] = src[k]; }); });
    return o;
  }
  function memSet(H, name, iso) {
    const m = get("candleMem." + H.pid, {}); const mm = m && typeof m === "object" && !Array.isArray(m) ? m : {};
    if (isoOk(iso)) mm[name] = iso; else delete mm[name];
    put("candleMem." + H.pid, mm);
  }
  // 3, 9, 40 ditë (dita e fjetjes është e para), 6 muaj dhe çdo përvjetor
  function memMark(iso) {
    const [y, m, d] = iso.split("-").map(Number), t = new Date(), t0 = new Date(t.getFullYear(), t.getMonth(), t.getDate()), d0 = new Date(y, m - 1, d);
    if (d0 > t0) return "";
    const n = Math.round((t0 - d0) / 864e5) + 1;
    if (n === 3 || n === 9 || n === 40) return n + " ditë";
    if (dkey(new Date(y, m - 1 + 6, d)) === dkey(t0)) return "6 muaj";
    const yrs = t0.getFullYear() - y;
    if (yrs >= 1 && t0.getMonth() === m - 1 && t0.getDate() === d) return yrs + (yrs === 1 ? " vit" : " vjet");
    return "";
  }

  const namesOf = (c) => String((c && c.for) || "").split(/\s*,\s*/).map((x) => x.trim()).filter(Boolean);
  const label = (c) => (c.for ? c.for : c.kind === "fjetur" ? "Për të gjithë të fjeturit" : "Për të gjithë");
  function leftText(c) {
    const ms = Math.max(0, MS - (Date.now() - c.at));
    const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000);
    return h > 0 ? `edhe ${h} orë e ${m} min` : `edhe ${Math.max(1, m)} min`;
  }
  const burnOf = (c) => clamp((Date.now() - c.at) / MS, 0, 1);
  const prayHref = (k) => (k === "fjetur" ? "#/kendi-lutjes/pershpirtja" : "#/kendi-lutjes/paraklisi-vogel");
  const prayName = (k) => (k === "fjetur" ? "Përshpirtja" : "Paraklisi i Vogël");

  let S = null;   // gjendja e faqes së hapur

  /* ---------- pamja ---------- */
  function seedRnd(at) { const s = Math.floor(at / 1000) % 100000; return (k) => (Math.sin(s * 9301 + k * 49297) + 1) / 2 % 1; }
  /* kandilarët: manualioni i të gjallëve (tavë e rrumbullakët mbi kolonë) dhe kanuni i të fjeturve (tavolinë e ulët me kryq); një SVG për secilin */
  const mkSlots = (cx, rows) => { const o = []; rows.forEach(([y, dxs, row]) => dxs.forEach((dx) => o.push({ x: cx + dx, y, row, a: Math.abs(dx) }))); return o.sort((a, b) => a.a - b.a || b.row - a.row); };
  const ST = {
    gjalle: { vw: 200, vh: 270, slots: mkSlots(100, [[66, [-55, -33, -11, 11, 33, 55], 1], [54, [-66, -44, -22, 0, 22, 44, 66], 0]]) },
    fjetur: { vw: 260, vh: 240, slots: mkSlots(130, [[121, [-90, -65, -40, -15, 15, 40, 65, 90], 1], [111, [-77, -52, -27, 27, 52, 77], 0]]) }
  };
  const uFor = (W) => clamp((W - 36) / 472, 0.5, 1.02);
  function standSVG(k, sw, sh, pts) {
    const g = ST[k], B = `fill="url(#qb${k})"`, V = (extra) => `<g fill="url(#qv${k})" ${extra || ""}>`;
    const defs = `<defs>
      <linearGradient id="qb${k}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#5a3a0c"/><stop offset=".16" stop-color="#b98a30"/><stop offset=".36" stop-color="#f7de98"/><stop offset=".5" stop-color="#d9ac4a"/><stop offset=".78" stop-color="#94651c"/><stop offset="1" stop-color="#4c300a"/></linearGradient>
      <linearGradient id="qv${k}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></linearGradient>
      <radialGradient id="qs${k}" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#e8d29c"/><stop offset=".7" stop-color="#c7a465"/><stop offset="1" stop-color="#8f6d37"/></radialGradient>
      <radialGradient id="qh${k}"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
      <pattern id="qg${k}" width="5" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".55" fill="#fff6dc" fill-opacity=".35"/><circle cx="3.4" cy="2.8" r=".6" fill="#4a3210" fill-opacity=".4"/></pattern></defs>`;
    const holes = (pts || []).map((p) => `<ellipse cx="${p.x}" cy="${p.y}" rx="3.4" ry="1.5" fill="#2e1e0a" fill-opacity=".8"/><ellipse cx="${p.x}" cy="${p.y + 1.3}" rx="3.2" ry="0.7" fill="#fff0c4" fill-opacity=".22"/>`).join("");
    const sand = (pts) => `<polygon points="${pts}" fill="url(#qs${k})"/><polygon points="${pts}" fill="url(#qg${k})"/>`;
    let body;
    if (k === "gjalle") {
      body = `<ellipse cx="100" cy="266" rx="92" ry="5" fill="url(#qh${k})"/>
        <rect x="24" y="260" width="152" height="7" rx="3" ${B}/><rect x="34" y="250" width="132" height="11" rx="4" ${B}/><rect x="48" y="240" width="104" height="11" rx="4" ${B}/>
        <path d="M88 212 L112 212 C114 228 128 236 146 241 L54 241 C72 236 86 228 88 212Z" ${B}/>
        <ellipse cx="100" cy="204" rx="17" ry="12" ${B}/><rect x="93" y="150" width="14" height="56" ${B}/>
        <ellipse cx="100" cy="172" rx="10.5" ry="5" ${B}/><ellipse cx="100" cy="186" rx="8" ry="3.4" ${B}/>
        <ellipse cx="100" cy="132" rx="19" ry="16" ${B}/><ellipse cx="100" cy="151" rx="13" ry="4" ${B}/>
        <path d="M80 100 L120 100 L112 116 L88 116Z" ${B}/><ellipse cx="100" cy="116" rx="22" ry="5.5" ${B}/>
        <path d="M6 61 C9 90 55 101 100 101 C145 101 191 90 194 61Z" ${B}/>
        <path d="M6 61 C9 90 55 101 100 101 C145 101 191 90 194 61Z" fill="url(#qv${k})"/>
        <path d="M14 76 C40 90 70 94 100 94 C130 94 160 90 186 76" stroke="#fbe6a6" stroke-opacity=".5" fill="none" stroke-width="1.2"/>
        <ellipse cx="100" cy="61" rx="95" ry="21" ${B}/><ellipse cx="100" cy="60" rx="88" ry="17.6" fill="#4a300c"/>
        <ellipse cx="100" cy="60.6" rx="86" ry="16" fill="url(#qs${k})"/><ellipse cx="100" cy="60.6" rx="86" ry="16" fill="url(#qg${k})"/>
        <path d="M16 58 C 44 40 156 40 184 58 C 156 47 44 47 16 58Z" fill="#000" fill-opacity=".2"/>
        <path d="M20 66 C 30 86 56 96 80 99" stroke="#fff" stroke-opacity=".38" fill="none" stroke-width="1.6" stroke-linecap="round"/>
        <ellipse cx="93" cy="126" rx="3.6" ry="8" fill="#fff" fill-opacity=".26"/><ellipse cx="93" cy="200" rx="3" ry="6" fill="#fff" fill-opacity=".24"/>
        <rect x="95" y="152" width="2.4" height="52" fill="#fff" fill-opacity=".18"/>` + holes;
    } else {
      body = `<ellipse cx="130" cy="236" rx="122" ry="5" fill="url(#qh${k})"/>
        <rect x="22" y="224" width="30" height="10" rx="3" ${B}/><rect x="208" y="224" width="30" height="10" rx="3" ${B}/>
        <rect x="38" y="198" width="184" height="7" rx="2" ${B}/>
        <rect x="31" y="168" width="14" height="58" ${B}/><rect x="215" y="168" width="14" height="58" ${B}/>
        <ellipse cx="38" cy="186" rx="9" ry="4" ${B}/><ellipse cx="38" cy="208" rx="8" ry="3.5" ${B}/><ellipse cx="222" cy="186" rx="9" ry="4" ${B}/><ellipse cx="222" cy="208" rx="8" ry="3.5" ${B}/>
        <rect x="20" y="152" width="220" height="17" rx="3" ${B}/>
        <path d="${[0, 1, 2, 3, 4, 5, 6].map((i) => `M${35 + i * 31} 168 V162 Q${48 + i * 31} 154 ${61 + i * 31} 162 V168`).join(" ")}" stroke="#3a2408" stroke-opacity=".6" fill="none" stroke-width="1.4"/>
        <rect x="12" y="132" width="236" height="20" rx="2" ${B}/><rect x="12" y="132" width="236" height="20" rx="2" fill="url(#qv${k})"/>
        <path d="M14 142 H246" stroke="#fbe6a6" stroke-opacity=".45" stroke-width="1.1"/>
        <polygon points="36,100 224,100 248,133 12,133" ${B}/><polygon points="42,104 218,104 240,129 20,129" fill="#4a300c"/>` + sand("44,106 216,106 236,127 24,127") + `
        <polygon points="44,106 216,106 219,111 41,111" fill="#000" fill-opacity=".2"/>
        <rect x="127" y="64" width="6" height="42" ${B}/>
        <rect x="127.8" y="6" width="4.4" height="60" ${B}/><rect x="113" y="17" width="34" height="4.4" rx="1.2" ${B}/><rect x="120" y="10" width="20" height="3.4" rx="1" ${B}/>
        <rect x="119" y="52" width="22" height="3.2" rx="1" ${B} transform="rotate(-12 130 53.6)"/>
        <circle cx="130" cy="6" r="2.4" fill="#f4d98a"/><circle cx="113" cy="19.2" r="2.2" fill="#f4d98a"/><circle cx="147" cy="19.2" r="2.2" fill="#f4d98a"/>
        <path d="M16 134 L40 102" stroke="#fff" stroke-opacity=".3" fill="none" stroke-width="1.4" stroke-linecap="round"/>` + holes;
    }
    return `<svg class="qs-svg" viewBox="0 0 ${g.vw} ${g.vh}" width="${sw}" height="${sh}" style="width:${sw}px;height:${sh}px" aria-hidden="true" focusable="false">${defs}${body}</svg>`;
  }
  function candleEl(c, sz, cls) {
    const burn = c.ghost ? 0 : cls.includes("spent") ? 1 : burnOf(c), r = seedRnd(c.at || 1);
    const nd = c.ghost || cls.includes("unlit") ? 0 : Math.min(3, 1 + Math.floor(burn * 3));
    const drips = Array.from({ length: nd }, (_, k) => `<i class="qr-drip ${r(k) < 0.5 ? "l" : "r"}" style="--len:${(3 + r(k + 9) * (3 + burn * 13)).toFixed(0)}px;--y:${(r(k + 17) * 2).toFixed(1)}px"></i>`).join("");
    const who = c.ghost ? "Ndiz qirin" : labelW(c);
    return `<button type="button" class="qr-c ${cls}${c.kind === "fjetur" ? " dead" : ""}${c.d === "s" ? " sm" : " pm"}${/^[a-z]{3,12}$/.test(c.k || "") ? " k-" + c.k : ""}" data-at="${c.ghost ? "ghost" : c.at}" style="--h:${sz.h}px;--w:${sz.w}px;--burn:${burn.toFixed(4)};--lean:${sz.lean}deg;left:${sz.left}px;bottom:${sz.bottom}px;z-index:${sz.z}" aria-label="${S.H.esc(who)}">
      <span class="qr-body"><span class="qr-wax"></span>${drips}<i class="qr-drop"></i></span></button>`;
  }
  // qirinjtë që mbaruan së djeguri kalojnë te të shuarit para se app.js t'i heqë nga lista
  function captureSpent() {
    const all = S.H.store.get("candles." + S.pid, []), now = Date.now();
    if (Array.isArray(all)) spent(all.filter((c) => c && +c.at > 0 && now - c.at >= MS), S.pid);
  }
  function stageHTML() {
    const { H } = S, now = Date.now();
    captureSpent();
    const live = H.list().slice().sort((a, b) => a.at - b.at);
    const out = outList(H.pid).filter((o) => !live.some((c) => c.at === o.at)).sort((a, b) => a.out - b.out);
    S.live = live; S.out = out;
    const rows = { gjalle: [], fjetur: [] };
    live.forEach((c) => rows[KIND(c.kind)].push({ c, cls: S.pending && S.pending.has(c.at) ? "unlit new" : "lit" }));
    out.forEach((c) => rows[KIND(c.kind)].push({ c, cls: "spent" }));
    S.ghost = !live.length && !out.length;
    if (S.ghost) rows[KIND(H.kind())].push({ c: { ghost: true, at: now, kind: KIND(H.kind()), d: S.design, k: S.design==="p" && window.FSArg ? FSArg.candleSkin() : "" }, cls: "unlit ghost" });
    const u = uFor(S.stage.clientWidth || 340); S.u = u;
    const head = Math.ceil(100 * u + 40);
    // vendet: qendra e kandilarit, gjysma e gjerësisë së përdorshme dhe dy rreshtat (pas, para) në njësi të viewBox
    const LAY = { gjalle: { cx: 100, X: 78, yb: 54, yf: 66 }, fjetur: { cx: 130, X: 88, yb: 111, yf: 121 } }, GAP = 5;
    return ["gjalle", "fjetur"].map((k) => {
      const dead = k === "fjetur", all = rows[k].slice(-PER_TIER), g = ST[k], L = LAY[k], lit = all.filter((x) => x.cls === "lit").length;
      const sw = Math.round(g.vw * u), sh = Math.round(g.vh * u);
      // përmasat e vërteta të çdo qiriri (premium më i gjerë e më i lartë); asnjëherë mbivendosje: trupat renditen majtas→djathtas me hapësirë
      const dim = (x) => { const r = seedRnd(x.c.at || 1), pm = x.c.d !== "s"; return { x, r, w: 8.6 * (0.92 + 0.16 * r(5)) * (pm ? 1.6 : 1), h: (dead ? 62 + 32 * r(3) : 76 + 36 * r(3)) * (pm ? 1.3 : 1) }; };
      let D = all.map(dim), sc = 1, extra = 0;
      const fit = () => { const n = D.length, sw0 = D.reduce((s, d) => s + d.w, 0); return Math.min(1, (2 * L.X - GAP * (n - 1)) / sw0); };
      sc = fit();
      while (D.length > 1 && sc < 0.6) { D.shift(); extra++; sc = fit(); }   // s'ka vend: qirinjtë më të vjetër zëvendësohen nga «+n»
      const n = D.length, wsum = D.reduce((s, d) => s + d.w * sc, 0), gap = n > 1 ? Math.min(26, (2 * L.X - wsum) / (n - 1)) : 0;
      let cur = L.cx - (wsum + gap * (n - 1)) / 2;
      const pts = [];
      const items = D.map((d, jx) => {
        const wv = d.w * sc, cxu = cur + wv / 2, yv = jx % 2 ? L.yf : L.yb; cur += wv + gap;
        pts.push({ x: cxu, y: yv });
        const w = Math.max(5, Math.round(wv * u)), flameRoom = Math.min(36, 3.6 * w) + 16;
        const h = Math.max(30, Math.min(Math.round(d.h * (0.7 + 0.3 * sc) * u), Math.floor(yv * u + head - flameRoom)));
        const lean = d.x.c.ghost ? 0 : +clamp((cxu - L.cx) / L.X * 1.5 + (d.r(7) - 0.5) * 0.6, -1.5, 1.5).toFixed(2);
        return candleEl(d.x.c, { h, w, lean, left: (cxu * u - (w + 16) / 2).toFixed(1), bottom: ((g.vh - yv) * u - 1).toFixed(1), z: jx % 2 ? 2 : 1 }, d.x.cls);
      }).join("");
      return `<div class="qs ${dead ? "dead" : "live"}" data-k="${k}"  style="width:${sw}px"><div class="qs-box" style="height:${head + sh}px">${standSVG(k, sw, sh, pts)}${items}</div>
        <p class="qs-lbl"><span>${dead ? "Për të fjeturit" : "Për të gjallët"}</span><i class="qs-n">${lit ? " · " + lit : ""}</i>${extra ? `<em class="qs-x">+${extra}</em>` : ""}</p></div>`;
    }).join("");
  }
  function updCounts() {
    if (!S || !S.tiers) return;
    const n = { gjalle: 0, fjetur: 0 };
    S.flames.forEach((f) => { if (f.st === "lit" || f.st === "ign") n[f.dead ? "fjetur" : "gjalle"]++; });
    S.tiers.querySelectorAll(".qs").forEach((t) => { const i = t.querySelector(".qs-n"), v = n[t.dataset.k]; if (i) i.textContent = v ? " · " + v : ""; });
  }
  function listHTML() {
    const { H } = S;
    const live = H.list();
    return live.map((c) => `
      <li data-at="${c.at}"${c.kind === "fjetur" ? ' class="dead"' : ""}>
        <span class="qr-mf" aria-hidden="true"><i></i></span>
        <button type="button" class="qr-li-main" data-open="${c.at}">
          <span class="qr-li-for">${c.kind === "fjetur" ? "✝ " : ""}${H.esc(label(c))}</span>${c.why ? `<span class="qr-why-b">${H.esc(c.why)}</span>` : ""}
          <span class="qr-li-bar"><i style="transform:scaleX(${(1 - burnOf(c)).toFixed(4)})"></i></span>
          <span class="qr-li-left">${leftText(c)}</span>
        </button>
        <button type="button" class="icon-btn small" data-add="${c.at}" aria-label="Shto emra">${H.icon("plus")}</button>
        <a class="icon-btn small" href="${prayHref(c.kind)}" aria-label="Lutu">${H.icon("cross")}</a>
      </li>`).join("");
  }

  function logHTML() {
    const st = logStats(S.pid), H = S.H;
    const cell = (c) => c.f ? `<i class="f"><b>${c.d}</b></i>`
      : `<i class="${c.n ? "l" + Math.min(3, c.n >= 4 ? 3 : c.n >= 2 ? 2 : 1) + (c.dead ? " d" : "") : ""}${c.today ? " t" : ""}" title="${c.d} ${MONTHS[c.m]}${c.n ? ": " + c.n + (c.n === 1 ? " qiri" : " qirinj") : ""}"><b>${c.d}</b></i>`;
    return `<h2>Ditari i qirinjve</h2>
      <div class="qr-stats"><div class="qr-stat"><b>${st.today}</b><span>sot</span></div><div class="qr-stat"><b>${st.streak}</b><span>ditë radhazi</span></div><div class="qr-stat"><b>${st.total}</b><span>gjithsej</span></div></div>
      <div class="qr-cal" role="img" aria-label="Pesë javët e fundit">${["H", "M", "M", "E", "P", "S", "D"].map((x) => `<em aria-hidden="true">${x}</em>`).join("")}${st.cells.map(cell).join("")}</div>
      ${st.whys.length ? `<div class="qr-whys" aria-label="Qëllimet">${st.whys.map(([w, k]) => `<span>${H.esc(w)} <b>${k}</b></span>`).join("")}</div>` : ""}`;
  }
  function renderLog() {
    if (!S || !S.logEl) return;
    const h = logHTML(); if (h !== S.logHtml) { S.logHtml = h; S.logEl.innerHTML = h; }
  }
  /* emrat e shpejtë: nga Njerëzit e mi dhe Diptikët (të gjallët / të fjeturit) */
  function chipNames(kind) {
    const st = S.H.store, arr = (k) => { const l = st.get(k, []); return Array.isArray(l) ? l : []; };
    const nm = (x) => String(typeof x === "string" ? x : (x && x.name) || "").replace(/\s+/g, " ").trim();
    const src = kind === "fjetur" ? arr("dipt.dead").map(nm) : arr("persons").map(nm).concat(arr("dipt.living").map(nm));
    const seen = new Set();
    return src.filter((x) => { const k = x.toLowerCase(); if (!x || seen.has(k)) return false; seen.add(k); return true; }).slice(0, 14);
  }
  function renderChips(kind) {
    if (!S || !S.chipsEl) return;
    const l = chipNames(kind), have = new Set(S.H.names(S.draft.value).map((x) => x.toLowerCase()));
    S.chipsEl.hidden = !l.length;
    S.chipsEl.innerHTML = l.length ? `<p class="qr-chips-t">${kind === "fjetur" ? "Nga Diptikët" : "Nga Njerëzit e mi"}</p>` + l.map((x) => `<button type="button" class="qr-chip" data-n="${S.H.esc(x)}" aria-pressed="${have.has(x.toLowerCase())}">${S.H.esc(x)}</button>`).join("") : "";
  }
  function syncChips() {
    if (!S || !S.chipsEl) return;
    const have = new Set(S.H.names(S.draft.value).map((x) => x.toLowerCase()));
    S.chipsEl.querySelectorAll(".qr-chip").forEach((b) => b.setAttribute("aria-pressed", String(have.has(b.dataset.n.toLowerCase()))));
  }

  function dsgHTML() {
    const C = window.FSCoins, d = S.design;
    return [["s", "Qiri i thjeshtë"], ["p", "Qiri premium"]].map(([k, t]) => `<button type="button" role="radio" data-d="${k}" aria-checked="${d === k}">${C ? C.preview(k === "s" ? "qiri_thjeshte" : "qiri_premium") : ""}<b>${t}</b>${C ? `<small>${C.priceChip(itemOf(k))}${C.holidayFree?.()?"":C.invChip(itemOf(k))}</small>` : ""}</button>`).join("");
  }
  function syncDsg() { if (S && S.box) S.box.querySelectorAll(".qr-dsg [data-d]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.d === S.design))); }
  function render(box, H) {
    stop();
    const kind = KIND(H.kind());
    S = { H, box, design: dsgGet(H), pid: H.pid, flames: new Map(), parts: [], smokes: [], pending: new Set(), running: false, visible: true, raf: 0, last: 0,
      why: null, sil: false, askAgain: false, ndP: null, lean: 0, leanV: 0, tilt: null, timers: [], offs: [], taper: null, target: null, sheet: null };
    box.innerHTML = `
      <section class="qr">
        <div class="qr-today" hidden></div>
        <div class="qr-lamp"></div>
        <div class="qr-stage" id="qrStage" data-artwork>
          <div class="qr-amb" aria-hidden="true"></div>
          <div class="qr-tiers"></div>
          <div class="qr-taper" aria-hidden="true"><i></i></div>
          <canvas class="qr-cv" aria-hidden="true"></canvas>
          <p class="qr-hint" aria-live="polite"></p>
        </div>
        <div class="qr-tools"></div>
        <form class="qr-form${kind === "fjetur" ? " k-dead" : ""}" id="qrForm" autocomplete="off">
          <div class="qr-kind" role="radiogroup">
            <button type="button" role="radio" data-k="gjalle" aria-checked="${kind === "gjalle"}">Për të gjallët</button>
            <button type="button" role="radio" data-k="fjetur" aria-checked="${kind === "fjetur"}">Për të fjeturit</button>
          </div>
          <label for="qrFor">${kind === "fjetur" ? "Për prehjen e kujt?" : "Për kë lutesh?"}</label>
          <div class="qr-chips" role="group" aria-label="Emra të shpejtë" hidden></div>
          <textarea id="qrFor" rows="3" maxlength="4000" enterkeyhint="enter" placeholder="${kind === "fjetur" ? "Gjyshi Kristo\nNëna Maria…" : "Nëna ime\nGjergji…"}">${H.esc(H.store.get("candleDraft." + H.pid, ""))}</textarea>
          <p class="qr-chips-t">Qëllimi</p>
          <div class="qr-why" role="group" aria-label="Qëllimi">${whyHTML(null)}</div>
          <div class="qr-dsg" role="radiogroup" aria-label="Lloji i qiririt">${dsgHTML()}</div>
          <div class="qr-skin"></div>
          <button class="btn primary qr-go" type="submit">${H.icon("candle")}<span>Ndiz qirin</span></button>
          <p class="qr-note">Digjet 24 orë.${window.FSCoins ? ` · <a class="qr-shop" href="#/dyqani">Dyqani</a>` : ""}</p>
        </form>
        <ul class="qr-list"></ul>
        <section class="qr-log" aria-label="Ditari i qirinjve"></section>
      </section>`;
    S.stage = box.querySelector(".qr-stage");
    S.tiers = box.querySelector(".qr-tiers");
    S.cv = box.querySelector(".qr-cv");
    S.ctx = S.cv.getContext("2d");
    S.amb = box.querySelector(".qr-amb");
    S.hint = box.querySelector(".qr-hint");
    S.taperEl = box.querySelector(".qr-taper");
    S.listEl = box.querySelector(".qr-list");
    S.draft = box.querySelector("#qrFor");
    S.chipsEl = box.querySelector(".qr-chips");
    S.logEl = box.querySelector(".qr-log");
    S.todayEl = box.querySelector(".qr-today");
    S.toolsEl = box.querySelector(".qr-tools");
    S.whyEl = box.querySelector(".qr-why");
    try { logAdd(H.pid, H.list().concat(outList(H.pid))); } catch (e) { /* */ }
    buildStage();
    renderList();
    renderChips(kind);
    renderLog();
    wire();
    try { if (window.FSArg) FSArg.mountQiri(box); } catch (e) { /* */ }
    return true;
  }

  function buildStage() {
    S.tiers.innerHTML = stageHTML();
    const keep = S.flames;
    S.flames = new Map();
    S.tiers.querySelectorAll(".qr-c").forEach((el) => {
      const key = el.dataset.at, old = keep.get(key), dead = el.classList.contains("dead");
      const st = el.classList.contains("lit") ? "lit" : el.classList.contains("spent") ? "out" : "unlit";
      const f = old && (old.st === st || (old.st === "ign" && st === "lit")) ? old
        : { st, k: st === "lit" ? 1 : 0, t0: 0, seed: (+key % 997) / 7 || Math.random() * 99, catchK: 0, ember: 0, bloom: 1 };
      f.el = el; f.body = el.querySelector(".qr-body"); f.dead = dead; f.key = key; f.lean = (parseFloat(el.style.getPropertyValue("--lean")) || 0) * Math.PI / 180;
      S.flames.set(key, f);
    });
    S.stage.classList.toggle("qr-empty", !!S.ghost);
    updCounts();
    measure();
    if (S.ghost) armTaper(S.flames.get("ghost"), false);
    else if (!S.pending.size) hideTaper();
    kick();
  }
  function renderList() {
    S.listEl.innerHTML = listHTML();
    renderTools(); renderToday();
  }
  function syncWhy() {
    if (S && S.whyEl) S.whyEl.querySelectorAll(".qr-wc").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.w === S.why)));
  }
  /* sot: dita e emrit e njerëzve të mi dhe përkujtimet e të fjeturve — një prekje ndez qiririn */
  async function renderToday() {
    const my = S; if (!my || !my.todayEl) return;
    if (!my.ndP) my.ndP = (my.H.nameDays ? my.H.nameDays() : Promise.resolve([])).catch(() => []);
    const nd = await my.ndP; if (S !== my) return;
    const H = my.H, live = H.list(), today = dkey(Date.now());
    const has = (name, kind) => live.some((c) => KIND(c.kind) === kind && dkey(c.at) === today && namesOf(c).some((x) => x.toLowerCase() === name.toLowerCase()));
    const mems = Object.entries(memMap(H)).map(([name, iso]) => ({ name, mark: memMark(iso) })).filter((x) => x.mark);
    const h = mems.map((m) => { const on = has(m.name, "fjetur");
      return `<div class="qr-mem${on ? " done" : ""}"><p>Sot: ${H.esc(m.mark)} · ${H.esc(m.name)}</p><button type="button" class="btn" data-mem="${H.esc(m.name)}"${on ? " disabled" : ""}>${H.icon("candle")}<span>${on ? "U ndez" : "Ndiz"}</span></button></div>`; }).join("")
      + (nd.length ? `<p class="qr-chips-t">Sot ka ditën e emrit</p><div class="qr-chips nd">${nd.map((x) => { const on = has(x.name, "gjalle"); return `<button type="button" class="qr-chip qr-nd" data-nd="${H.esc(x.name)}" aria-pressed="${on}"${on ? " disabled" : ""}>${H.icon("candle")}<span>${H.esc(x.name)}</span></button>`; }).join("")}</div>` : "");
    if (h !== my.todayHtml) { my.todayHtml = h; my.todayEl.innerHTML = h; }
    my.todayEl.hidden = !h;
  }
  function renderTools() {
    if (!S || !S.toolsEl) return;
    const n = outAll(S.pid).length, H = S.H;
    S.toolsEl.innerHTML = S.askAgain && n
      ? `<div class="qr-ask"><span>${n === 1 ? "Të ndizet 1 qiri?" : `Të ndizen ${n} qirinj?`}</span><button type="button" class="btn glass" data-againno>Jo</button><button type="button" class="btn primary" data-againyes>Ndiz</button></div>`
      : `<button type="button" class="qr-tool" data-sil>${H.icon("moon")}<span>Heshtja</span></button>`
        + (n ? `<button type="button" class="qr-tool" data-again>${H.icon("refresh")}<span>Ndiz përsëri të djeshmit</span></button>` : "");
  }
  // të gjithë qirinjtë që u shuan në 48 orët e fundit, me të njëjtat emra e qëllime
  async function relightAll() {
    const H = S.H, my = S, l = outAll(S.pid); S.askAgain = false;
    if (!l.length) { renderTools(); return; }
    const need = {}; l.forEach((c) => { const k = itemOf(c.d === "s" ? "s" : "p"); need[k] = (need[k] || 0) + 1; });
    if (!(await pay(need)) || S !== my) { if (S === my) renderTools(); return; }
    const all = H.store.get("candles." + S.pid, []), t = Date.now(), recs = [];
    l.slice().sort((a, b) => a.at - b.at).forEach((c, i) => { const r = { for: c.for || "", at: t + i, kind: KIND(c.kind), d: c.d === "s" ? "s" : "p" }; if (c.why) r.why = c.why; if(c.k)r.k=c.k; recs.push(r); });
    recs.slice().reverse().forEach((r) => all.unshift(r));
    H.store.set("candles." + S.pid, all);
    put("candlesOut." + S.pid, []);
    H.sync();
    try { logAdd(S.pid, recs); renderLog(); } catch (e) { /* */ }
    buildStage(); renderList();
    const now = performance.now();
    recs.forEach((r) => { const f = S.flames.get(String(r.at)); if (f && !reduced()) { f.st = "ign"; f.t0 = now; f.k = 0; f.catchK = 0; } });
    if (!reduced()) S.flash = 1;
    H.haptic([10, 40, 22]);
    H.toast(recs.length === 1 ? "Qiriri u ndez" : recs.length + " qirinj u ndezën");
    try { S.stage.scrollIntoView({ block: "center", behavior: reduced() ? "auto" : "smooth" }); } catch (e) { /* */ }
    kick();
  }

  /* ---------- matjet ---------- */
  const relPos = (el) => { let x = 0, y = 0; while (el && el !== S.stage) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; } return { x, y }; };
  function measure() {
    if (!S) return;
    const W = S.stage.clientWidth, Hh = S.stage.clientHeight;
    if (!W || !Hh) return;
    const dpr = Math.min(window.devicePixelRatio || 1, isLite() ? 1.25 : 2);
    if (S.W !== W || S.Hh !== Hh || S.dpr !== dpr) {
      S.W = W; S.Hh = Hh; S.dpr = dpr;
      S.cv.width = Math.round(W * dpr); S.cv.height = Math.round(Hh * dpr);
    }
    const nu = uFor(W);
    if (S.u && Math.abs(nu - S.u) > 0.015 && !S.rebuilding) { S.rebuilding = true; try { buildStage(); } finally { S.rebuilding = false; } return; }
    S.flames.forEach((f) => {
      const p = relPos(f.body), bh = f.body.offsetHeight, ln = f.lean || 0;
      f.cw = f.body.offsetWidth; f.bh = bh; f.x = p.x + f.cw / 2 + Math.sin(ln) * bh; f.y = p.y + bh * (1 - Math.cos(ln));
      f.wl = clamp(f.cw * 0.5, 3, 6);             // gjatësia e fitilit
      f.fh = clamp(f.cw * 3.6, 19, 36);           // lartësia e flakës
    });
    S.rest = { x: W - 14, y: 30 };   // qiri-ndezësi pushon në qoshen e sipërme djathtas, larg tavave
    if (S.taper && !S.taper.drag && !S.taper.tw) placeTaper(S.taper.home ? S.rest.x : S.taper.x, S.taper.home ? S.rest.y : S.taper.y);
    const sv = S.tiers.querySelector(".qs-svg"); S.floorY = sv ? relPos(sv).y + sv.getBoundingClientRect().height - 4 : 0;
    if (!S.running) drawStatic();
  }

  /* ---------- qiri-ndezësi ---------- */
  function placeTaper(x, y) {
    const T = S.taper; if (!T) return;
    T.vx = T.x == null ? 0 : (x - T.x); T.x = x; T.y = y;
    S.taperEl.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(-32deg)`;
  }
  function armTaper(target, auto) {
    if (!target) return;
    S.target = target;
    if (!S.taper) { S.taper = { x: null, y: null, vx: 0, lean: 0, home: true, k: 0 }; }
    S.taper.home = true;
    placeTaper(S.rest.x, S.rest.y);
    S.taperEl.classList.add("on");
    S.hint.textContent = "Afroje flakën te fitili";
    S.hint.classList.add("on");
    clearTimeout(S.autoT);
    if (auto) S.autoT = setTimeout(autoLight, 1500);
    kick();
  }
  function hideTaper() {
    clearTimeout(S.autoT);
    S.target = null;
    if (S.taperEl) S.taperEl.classList.remove("on");
    if (S.hint) S.hint.classList.remove("on");
    setTimeout(() => { if (S && !S.target) S.taper = null; }, 450);
  }
  function tweenTaper(to, ms) {
    const T = S.taper; if (!T) return Promise.resolve();
    const from = { x: T.x, y: T.y }, t0 = performance.now(), arc = Math.min(60, Math.hypot(to.x - from.x, to.y - from.y) * 0.25);
    return new Promise((res) => { T.tw = { from, to, t0, ms, arc, res }; kick(); });
  }
  // flaka e qiri-ndezësit takon fitilin?
  const flamePt = () => ({ x: S.taper.x + S.taper.lean * 6, y: S.taper.y - 9 });
  async function autoLight() {
    const f = S && S.target; if (!f || f.st !== "unlit" || !S.taper || S.taper.drag || S.taper.busy) return;
    if (reduced()) { ignite(f); return; }
    S.taper.busy = true; S.taper.home = false;
    S.hint.classList.remove("on");
    await tweenTaper({ x: f.x + 6, y: f.y - f.wl + 4 }, 950);
    if (!S || S.target !== f) return;
    S.taper.busy = false;   // kontakti e ndez vetë në kuadrin pasues
  }
  async function retreat() {
    if (!S || !S.taper) return;
    S.taper.busy = true; S.taper.home = true;
    await tweenTaper({ x: S.rest.x, y: S.rest.y }, 700);
    if (S && S.taper) S.taper.busy = false;
    if (S && !S.target) hideTaper();
  }

  /* ---------- ndezja dhe shuarja ---------- */
  function saveNew(names, kind, why, keep, design, skin) {
    const { H } = S, all = H.store.get("candles." + S.pid, []);
    const rec = { for: names, at: Date.now(), kind: KIND(kind), d: (design || S.design) === "s" ? "s" : "p" };
    if (why) rec.why = why;
    try { if (window.FSArg) { const k = rec.d === "p" ? (skin===undefined?FSArg.candleSkin():skin) : ""; if (k) rec.k = k; setTimeout(() => FSArg.act("qiri"), 0); } } catch (e) { /* */ }
    all.unshift(rec);
    H.store.set("candles." + S.pid, all);
    if (!keep) {
      H.store.set("candleDraft." + S.pid, "");
      if (S.draft) S.draft.value = "";
      S.why = null; syncWhy();
    }
    H.sync();
    try { logAdd(S.pid, [rec]); renderLog(); syncChips(); } catch (e) { /* */ }
    S.live = H.list().slice().sort((a, b) => a.at - b.at);
    return rec;
  }
  function ignite(f) {
    if (!f || (f.st !== "unlit")) return;
    if (f.key === "ghost" && !f.paid) {   // qiriri i parë paguhet (inventar ose monedha) para se të ndizet
      if (!f.paying && !(f.denyUntil > Date.now())) {
        f.paying = true; const my = S;
        pay({ [itemOf(S.design)]: 1 }).then((ok) => {
          f.paying = false;
          if (!ok || S !== my) { f.denyUntil = Date.now() + 4000; if (S === my && S.taper) { S.taper.busy = false; retreat(); } return; }
          f.paid = true; if (S.flames.get("ghost") === f) ignite(f);
        });
      }
      return;
    }
    if (f.key === "ghost") {   // qiriri i parë: ruhet në çastin e ndezjes, me emrat e shkruar
      const rec = saveNew(S.H.names(S.draft ? S.draft.value : "").join(", ").slice(0, 4000), S.H.kind(), S.why);
      S.flames.delete("ghost"); f.key = String(rec.at); f.el.dataset.at = rec.at; S.flames.set(f.key, f);
      f.el.classList.remove("ghost"); S.ghost = false; S.stage.classList.remove("qr-empty"); if (/^[a-z]{3,12}$/.test(rec.k || "")) f.el.classList.add("k-" + rec.k);
      f.el.setAttribute("aria-label", labelW(rec));
    }
    S.pending.delete(+f.key);
    f.el.classList.remove("unlit", "new"); f.el.classList.add("lit");
    f.st = reduced() ? "lit" : "ign"; f.t0 = performance.now(); f.k = reduced() ? 1 : 0; f.catchK = 0;
    updCounts();
    S.target = null;
    S.hint.classList.remove("on");
    if (!reduced()) {
      burst(f.x, f.y - f.wl, f.dead ? 9 : 15);
      S.flash = 1;
      try { S.H.sfx && S.H.sfx.crackle && S.H.sfx.crackle(3); } catch (e) { /* */ }
    }
    S.H.haptic([10, 40, 22]);
    S.H.toast("Qiriri u ndez");
    renderList();
    if (S.taper) setTimeout(retreat, reduced() ? 0 : 520);
    if (reduced()) { hideTaper(); drawStatic(); }
    kick();
  }
  function die(f) {
    if (!f || (f.st !== "lit" && f.st !== "ign")) return;
    f.st = "die"; f.t0 = performance.now();
    if (!wantRun()) doneDie(f);
    else setTimeout(() => { if (S && f.st === "die") doneDie(f); }, 2600);   // edhe kur shfletuesi ndal kuadrot
    kick();
  }
  // flaka u shua: fitili nxjerr një fije tymi që përdridhet, prushi i fitilit fiket ngadalë
  function doneDie(fl) {
    fl.st = "out"; fl.k = 0; fl.ember = reduced() ? 0 : 1;
    if (!reduced()) smoke(fl.x, fl.y - fl.wl, 2.6, 1);
    S.H.haptic(8);
    fl.el.classList.remove("lit"); fl.el.classList.add("spent");
    updCounts();
    clearTimeout(S.rebuildT); S.rebuildT = setTimeout(() => { if (S) { buildStage(); renderList(); } }, reduced() ? 300 : 4200);
  }
  function burst(x, y, n) {
    if (isLite()) n = Math.ceil(n / 2);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = 40 + Math.random() * 110;
      S.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 140, life: 0, max: 0.35 + Math.random() * 0.5, r: 0.8 + Math.random() * 1.1, hot: 1 });
    }
  }
  function smoke(x, y, dur, strength) {
    S.smokes.push({ x, y, until: performance.now() + dur * 1000, acc: 0, pts: [], ph: Math.random() * 9, a: strength || 1 });
  }

  /* ---------- cikli i animacionit ---------- */
  function wantRun() {
    if (!S || !S.visible || document.hidden || S.sheet || S.sil) return false;   // nën fletën e emrave (me blur) flaka pushon
    if (reduced()) return false;
    // pa flakë, pa qiri-ndezës e pa tym nuk ka asgjë për të lëvizur
    for (const f of S.flames.values()) if (f.st === "lit" || f.st === "ign" || f.st === "die" || f.ember > 0 || f.catchK > 0) return true;
    return !!(S.target || (S.taper && S.taperEl.classList.contains("on")) || S.parts.length || S.smokes.length || S.flash);
  }
  function kick() {
    if (!S) return;
    if (wantRun()) { if (!S.running) { S.running = true; S.last = performance.now(); S.raf = requestAnimationFrame(frame); } }
    else { if (S.running) { S.running = false; cancelAnimationFrame(S.raf); S.raf = 0; } drawStatic(); }
  }
  function frame(ts) {
    S.raf = 0;
    if (!S || !S.running) return;
    const cap = isLite() ? 30 : 60, now = performance.now();
    if (now - S.last < 1000 / cap - 2) { S.raf = requestAnimationFrame(frame); return; }
    S.rawDt = Math.min(0.25, (now - S.last) / 1000);
    const dt = Math.min(0.05, S.rawDt); S.last = now;
    update(dt, now);
    if (!S) return;
    draw(now / 1000);
    if (!wantRun()) { S.running = false; return; }
    S.raf = requestAnimationFrame(frame);
  }

  function update(dt, now) {
    // anja e flakëve: pjerrësia e telefonit (nëse ka) me sustë, ose një lëkundje e lirë e ajrit
    const tgt = S.tilt == null ? 0 : clamp(-S.tilt / 50, -1, 1) * 0.32;
    S.leanV += (tgt - S.lean) * 26 * dt; S.leanV *= 1 - Math.min(1, 3.6 * dt); S.lean += S.leanV * dt;
    if (S.flash) S.flash = Math.max(0, S.flash - dt * 1.4);
    const T = S.taper;
    if (T && T.tw) {
      const w = T.tw, p = clamp((now - w.t0) / w.ms, 0, 1), e = easeIO(p);
      placeTaper(w.from.x + (w.to.x - w.from.x) * e, w.from.y + (w.to.y - w.from.y) * e - w.arc * Math.sin(Math.PI * p));
      if (p >= 1) { T.tw = null; w.res(); }
    }
    if (T) { T.lean += ((-clamp((T.vx || 0) / (dt * 900), -0.6, 0.6)) - T.lean) * Math.min(1, dt * 8); T.vx *= 0.6; }
    // kontakti: flaka e qiri-ndezësit mbi fitil → fitili kap zjarrin
    const f = S.target;
    if (T && f && f.st === "unlit") {
      const p = flamePt(), d = Math.hypot(p.x - f.x, p.y - (f.y - f.wl));
      if (d < 15) { f.catchK = Math.min(1, f.catchK + (S.rawDt || dt) / 0.45); if (f.catchK >= 1) ignite(f); }
      else f.catchK = Math.max(0, f.catchK - dt * 2);
    }
    S.flames.forEach((fl) => {
      if (fl.st === "ign") {
        const p = (now - fl.t0) / 1500;
        if (p >= 1) { fl.st = "lit"; fl.k = 1; fl.bloom = 1; }
        else {
          fl.k = p < 0.12 ? 0.2 * p / 0.12 : p < 0.42 ? 0.2 + 1.05 * easeOut((p - 0.12) / 0.3) : 1 + 0.25 * (1 - (p - 0.42) / 0.58) * Math.cos((p - 0.42) * 14);
          fl.bloom = 1 + 0.8 * Math.pow(1 - p, 2);
        }
      } else if (fl.st === "die") {
        const p = (now - fl.t0) / 1900;
        fl.k = Math.max(0, Math.pow(1 - p, 1.4));
        if (p >= 1) doneDie(fl);
      }
      if (fl.ember > 0) fl.ember = Math.max(0, fl.ember - dt / 4.5);
      // shkëndija dhe fije tymi të rralla nga flakët që digjen
      if (fl.st === "lit" && !isLite()) {
        if (Math.random() < dt * (fl.dead ? 0.06 : 0.14)) S.parts.push({ x: fl.x + (Math.random() - 0.5) * 3, y: fl.y - fl.wl - fl.fh * 0.9, vx: (Math.random() - 0.5) * 14, vy: -22 - Math.random() * 26, g: -4, life: 0, max: 1.4 + Math.random() * 1.4, r: 0.6 + Math.random() * 0.7, hot: 0 });
        if (Math.random() < dt * 0.025) smoke(fl.x, fl.y - fl.wl - fl.fh, 0.5, 0.35);
      }
    });
    for (let i = S.parts.length - 1; i >= 0; i--) {
      const p = S.parts[i]; p.life += dt;
      if (p.life >= p.max) { S.parts.splice(i, 1); continue; }
      p.vy += p.g * dt; p.vx += fbm(p.life * 2 + i) * 18 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    }
    S.smokes.forEach((s) => {
      if (now < s.until) { s.acc += dt; while (s.acc > 0.03) { s.acc -= 0.03; s.pts.push({ x: s.x, y: s.y, age: 0, ph: s.ph + s.pts.length * 0.07 }); } }
      s.pts.forEach((p) => {
        p.age += dt;
        p.y -= (16 + p.age * 9) * dt;
        p.x += (fbm(p.ph + p.age * 0.9) * 22 + Math.sin(p.age * 2.6 + s.ph) * 6 + S.lean * 30) * dt;
      });
      s.pts = s.pts.filter((p) => p.age < 3.4);
    });
    S.smokes = S.smokes.filter((s) => s.pts.length || now < s.until);
  }

  /* ---------- vizatimi ---------- */
  // pika e flakës: bark i plotë poshtë, maja e hollë që ndjek ajrin
  function flamePath(c, x, y, w, h, lean) {
    const tx = x + lean * h * 1.12, ty = y - h, bx = x + lean * h * 0.16, mx = x + lean * h * 0.5;
    c.beginPath();
    c.moveTo(x, y + w * 0.3);
    c.bezierCurveTo(x - w * 0.5, y + w * 0.3, bx - w * 0.66, y - h * 0.16, bx - w * 0.44, y - h * 0.36);
    c.bezierCurveTo(mx - w * 0.3, y - h * 0.58, tx - w * 0.05, y - h * 0.82, tx, ty);
    c.bezierCurveTo(tx + w * 0.05, y - h * 0.82, mx + w * 0.3, y - h * 0.58, bx + w * 0.44, y - h * 0.36);
    c.bezierCurveTo(bx + w * 0.66, y - h * 0.16, x + w * 0.5, y + w * 0.3, x, y + w * 0.3);
  }
  function drawFlame(c, x, y, h, w, lean, I, dead, bloom) {
    c.globalCompositeOperation = "lighter";
    // dy drita: kurora e ngushtë pranë flakës dhe shkëlqimi i gjerë në ajër
    const gx = x + lean * h * 0.3, gy = y - h * 0.42;
    let r = h * (dead ? 2.7 : 3.7) * bloom;
    let g = c.createRadialGradient(gx, gy, 0, gx, gy, r);
    g.addColorStop(0, `rgba(255,${dead ? 168 : 184},${dead ? 100 : 104},${(dead ? 0.24 : 0.34) * I})`);
    g.addColorStop(0.16, `rgba(255,150,64,${(dead ? 0.13 : 0.19) * I})`);
    g.addColorStop(0.45, `rgba(255,112,38,${(dead ? 0.045 : 0.065) * I})`);
    g.addColorStop(1, "rgba(255,90,26,0)");
    c.fillStyle = g; c.fillRect(gx - r, gy - r, r * 2, r * 2);
    // mbështjellja: portokalli e tejdukshme, më e errët te maja
    flamePath(c, x, y, w * 1.14, h * 1.04, lean);
    g = c.createLinearGradient(x, y + w * 0.3, x + lean * h, y - h);
    g.addColorStop(0, `rgba(48,84,220,${0.3 * I})`);
    g.addColorStop(0.1, `rgba(200,100,60,${0.3 * I})`);
    g.addColorStop(0.3, `rgba(255,136,40,${0.62 * I})`);
    g.addColorStop(0.75, `rgba(255,112,28,${0.6 * I})`);
    g.addColorStop(1, "rgba(255,84,16,0.06)");
    c.fillStyle = g; c.fill();
    // trupi i ndritshëm i flakës
    flamePath(c, x + lean * h * 0.04, y - h * 0.09, w * 0.8, h * 0.84, lean * 0.96);
    g = c.createLinearGradient(x, y, x + lean * h, y - h * 0.92);
    g.addColorStop(0, `rgba(255,150,60,${0.12 * I})`);
    g.addColorStop(0.2, `rgba(255,206,112,${0.7 * I})`);
    g.addColorStop(0.5, `rgba(255,${dead ? 226 : 238},${dead ? 160 : 178},${(dead ? 0.84 : 0.98) * I})`);
    g.addColorStop(1, `rgba(255,176,64,${0.4 * I})`);
    c.fillStyle = g; c.fill();
    // zemra e bardhë
    flamePath(c, x + lean * h * 0.1, y - h * 0.24, w * 0.42, h * 0.46, lean * 0.92);
    c.fillStyle = `rgba(255,255,244,${(dead ? 0.55 : 0.78) * I})`; c.fill();
    c.globalCompositeOperation = "source-over";
    // zona e errët e avullit rreth fitilit
    g = c.createRadialGradient(x, y - h * 0.08, 0, x, y - h * 0.08, Math.max(1, h * 0.17));
    g.addColorStop(0, `rgba(96,40,14,${0.5 * I})`); g.addColorStop(1, "rgba(120,50,16,0)");
    c.fillStyle = g; c.beginPath(); c.ellipse(x + lean * h * 0.05, y - h * 0.08, w * 0.24, h * 0.16, lean * 0.5, 0, 6.29); c.fill();
    // kupa blu në fund
    c.globalCompositeOperation = "lighter";
    c.strokeStyle = `rgba(84,128,240,${0.32 * I})`; c.lineWidth = Math.max(0.8, w * 0.11); c.lineCap = "round";
    c.beginPath(); c.arc(x, y - w * 0.12, w * 0.4, 0.5, 2.64); c.stroke();
    c.globalCompositeOperation = "source-over";
  }
  function drawWick(c, x, y, wl, lean, k, ember, spent) {
    const tx = x + lean * wl * 0.9 + (spent ? wl * 0.35 : wl * 0.12), ty = y - wl * (spent ? 0.8 : 1);
    c.globalCompositeOperation = "source-over";
    c.strokeStyle = spent ? "#120a06" : "#24140a"; c.lineCap = "round"; c.lineWidth = Math.max(1.1, wl * 0.24);
    c.beginPath(); c.moveTo(x, y + 1); c.quadraticCurveTo(x + lean * 2, y - wl * 0.6, tx, ty); c.stroke();
    if (ember > 0.01) {
      c.globalCompositeOperation = "lighter";
      const g = c.createRadialGradient(tx, ty, 0, tx, ty, wl * 0.9 + 2);
      g.addColorStop(0, `rgba(255,${120 + 80 * ember | 0},60,${0.95 * ember})`); g.addColorStop(1, "rgba(255,60,20,0)");
      c.fillStyle = g; c.beginPath(); c.arc(tx, ty, wl * 0.9 + 2, 0, 6.29); c.fill();
    }
    return { x: tx, y: ty };
  }
  function drawWax(c, f, I) {
    // dylli i tejdukshëm: drita hyn nga maja dhe zbret brenda trupit; pellgu i shkrirë shkëlqen
    const { x, y, cw } = f, bh = f.bh || cw * 6, dp = Math.min(bh - 2, cw * 5.2), hw = cw * 0.5;
    c.globalCompositeOperation = "lighter";
    let g;
    if (dp > 3) {
      c.save(); c.translate(x, y); c.rotate(f.lean || 0);
      g = c.createLinearGradient(0, 0, 0, dp);
      g.addColorStop(0, `rgba(255,190,104,${0.62 * I})`); g.addColorStop(0.25, `rgba(255,150,64,${0.4 * I})`); g.addColorStop(0.62, `rgba(240,104,34,${0.14 * I})`); g.addColorStop(1, "rgba(220,80,20,0)");
      c.fillStyle = g; c.fillRect(-hw, 0, cw, dp); c.restore();
    }
    g = c.createRadialGradient(x, y, 0, x, y + 1, cw * 0.52);
    g.addColorStop(0, `rgba(255,250,220,${0.95 * I})`); g.addColorStop(0.6, `rgba(255,204,104,${0.62 * I})`); g.addColorStop(1, `rgba(226,146,46,${0.2 * I})`);
    c.fillStyle = g; c.beginPath(); c.ellipse(x, y + 1, cw * 0.47, Math.max(1.4, cw * 0.16), 0, 0, 6.29); c.fill();
    // drita që bie mbi qirinjtë fqinjë dhe pellgu i saj mbi rërë, te këmba e qiririt
    let r = 70 + cw * 5;
    g = c.createRadialGradient(x, y + 22, 0, x, y + 22, r);
    g.addColorStop(0, `rgba(255,160,64,${0.12 * I})`); g.addColorStop(1, "rgba(255,120,40,0)");
    c.fillStyle = g; c.fillRect(x - r, y + 22 - r, r * 2, r * 2);
    const by = y + bh, near = clamp(1.25 - bh / 170, 0.35, 1); r = 34;
    c.save(); c.translate(x, by); c.scale(1, 0.2);
    g = c.createRadialGradient(0, 0, cw * 0.4, 0, 0, r); g.addColorStop(0, `rgba(255,196,108,${0.42 * near * I})`); g.addColorStop(1, "rgba(255,150,60,0)");
    c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore();
  }
  // dyshemeja e lëmuar: çdo flakë lë një gjurmë të zbehtë drite poshtë kandilarit
  function drawFloor(c, t) {
    const y0 = S.floorY; if (!y0 || isLite()) return;
    const hh = Math.min(46, S.Hh - y0); if (hh < 8) return;
    c.globalCompositeOperation = "lighter";
    S.flames.forEach((f) => {
      if (f.x == null || !(f.st === "lit" || f.st === "ign" || f.st === "die") || f.k < 0.02) return;
      const w = 9 + f.cw * 0.7 + (S.running ? fbm(t * 1.1 + f.seed) * 2 : 0), a = Math.min(1, f.k) * (f.dead ? 0.11 : 0.16);
      c.save(); c.translate(f.x, y0 + hh * 0.42); c.scale(w / hh, 1);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, hh * 0.58); g.addColorStop(0, `rgba(255,176,84,${a})`); g.addColorStop(1, "rgba(255,130,40,0)");
      c.fillStyle = g; c.fillRect(-hh, -hh * 0.6, hh * 2, hh * 1.2); c.restore();
    });
  }
  function drawSmoke(c) {
    c.globalCompositeOperation = "source-over"; c.lineCap = "round"; c.lineJoin = "round";
    S.smokes.forEach((s) => {
      const p = s.pts;
      for (let i = 1; i < p.length; i++) {
        const a = p[i], b = p[i - 1], life = 1 - a.age / 3.4;
        c.strokeStyle = `rgba(214,204,194,${(0.3 * life * life * s.a).toFixed(3)})`;
        c.lineWidth = 1 + a.age * 3.6;
        c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(a.x, a.y); c.stroke();
      }
    });
  }
  function drawParts(c) {
    c.globalCompositeOperation = "lighter";
    S.parts.forEach((p) => {
      const l = 1 - p.life / p.max;
      c.fillStyle = p.hot ? `rgba(255,${200 + 55 * l | 0},${120 + 100 * l | 0},${l})` : `rgba(255,${150 + 60 * l | 0},70,${0.85 * l})`;
      c.beginPath(); c.arc(p.x, p.y, p.r * (p.hot ? 1 : 0.6 + l * 0.6), 0, 6.29); c.fill();
    });
  }
  function draw(t) {
    const c = S.ctx; if (!c || !S.W) return;
    c.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
    c.clearRect(0, 0, S.W, S.Hh);
    let sum = 0, n = 0;
    const still = !S.running;
    drawFloor(c, t);
    S.flames.forEach((f) => {
      if (f.x == null) return;
      const lit = f.st === "lit" || f.st === "ign" || f.st === "die";
      const n1 = still ? 0 : fbm(t * 1.25 + f.seed), n2 = still ? 0 : fbm(t * 7.3 + f.seed * 3.1);
      const gust = still ? 0 : clamp((vn(t * 0.23 + f.seed * 1.7) - 0.7) * 3.3, 0, 1);
      const amp = (f.dead ? 0.6 : 1) * (f.st === "die" ? 2.4 : 1);
      const drift = still ? 0 : fbm(t * 0.37 + f.seed * 5.3) * 0.1 + n2 * 0.035 * (1 + gust * 3) * amp;
      const lean = S.lean + drift;
      if (lit && f.k > 0.001) drawWax(c, f, Math.min(1, f.k) * (f.dead ? 0.7 : 1));
      const tip = drawWick(c, f.x, f.y, f.wl, lean * 0.6, f.k, f.st === "unlit" ? f.catchK : f.ember, f.st === "out");
      if (lit && f.k > 0.001) {
        const k = f.k, flick = 1 + (0.07 * n1 + 0.05 * n2 * (1 + gust * 2)) * amp;
        const h = f.fh * (f.dead ? 0.86 : 1) * k * flick, w = f.fh * 0.33 * (0.55 + 0.45 * Math.min(1, k)) * (1 + 0.04 * n1 - 0.03 * n2);
        const I = clamp(Math.min(1, k * 1.4), 0, 1) * (f.dead ? 0.74 : 1) * (1 + 0.06 * n2);
        drawFlame(c, tip.x, tip.y + f.wl * 0.55, h, w, lean, I, f.dead, f.bloom || 1);
        sum += I * (f.dead ? 0.6 : 1); n++;
      }
    });
    // qiri-ndezësi
    const T = S.taper;
    if (T && T.x != null && S.taperEl.classList.contains("on")) {
      const n2 = still ? 0 : fbm(t * 8.1 + 77), n1 = still ? 0 : fbm(t * 1.4 + 31);
      const lean = S.lean + T.lean + (still ? 0 : fbm(t * 0.5 + 9) * 0.08);
      drawWick(c, T.x, T.y, 5, lean, 1, 0, false);
      drawFlame(c, T.x + lean * 3, T.y - 1.5, 25 * (1 + 0.07 * n1 + 0.06 * n2), 9.5, lean, 0.95, false, 0.9);
      sum += 0.5; n++;
    }
    drawSmoke(c);
    drawParts(c);
    c.globalCompositeOperation = "source-over";
    // drita e përgjithshme e kandilarit merr frymë me flakët
    const amb = clamp((n ? 0.32 + 0.12 * Math.min(6, n) : 0.08) * (n ? sum / n : 1) + (S.flash || 0) * 0.5, 0, 1);
    if (Math.abs((S.ambV || 0) - amb) > 0.01) { S.ambV = amb; S.amb.style.opacity = amb.toFixed(3); }
  }
  function drawStatic() { if (S && S.ctx && S.W) draw(0); }

  /* ---------- koha: qiriri shkurtohet në kohë reale, shuhet pas 24 orësh ---------- */
  function tick() {
    if (!S) return;
    const now = Date.now();
    let moved = false;
    S.flames.forEach((f) => {
      if (f.st === "unlit" && f.key !== "ghost" || f.st === "lit" || f.st === "ign") {
        const c = S.live && S.live.find((x) => String(x.at) === f.key); if (!c) return;
        const b = burnOf(c);
        f.el.style.setProperty("--burn", b.toFixed(4)); moved = true;
        if (now - c.at >= MS && f.st !== "unlit") { spent([c], S.pid); die(f); }   // ruhet menjëherë për «Ndize përsëri»
      }
    });
    S.listEl.querySelectorAll("li[data-at]").forEach((li) => {
      const c = S.live && S.live.find((x) => String(x.at) === li.dataset.at); if (!c) return;
      const l = li.querySelector(".qr-li-left"), bar = li.querySelector(".qr-li-bar i");
      if (l) l.textContent = now - c.at >= MS ? "U shua" : leftText(c);
      if (bar) bar.style.transform = `scaleX(${(1 - burnOf(c)).toFixed(4)})`;
    });
    if (moved) measure();
    renderLog();
  }

  /* ---------- emrat e një qiriri ---------- */
  function findRec(at) {
    const live = S.H.store.get("candles." + S.pid, []).find((x) => x && x.at === at);
    if (live) return { c: live, out: false };
    const o = outAll(S.pid).find((x) => x.at === at);
    return o ? { c: o, out: true } : null;
  }
  function setNames(at, txt) {
    const names = S.H.names(txt).join(", ").slice(0, 4000);
    const all = S.H.store.get("candles." + S.pid, []), c = all.find((x) => x && x.at === at);
    if (c) { if (c.for === names) return false; c.for = names; S.H.store.set("candles." + S.pid, all); S.H.sync(); return true; }
    const out = outAll(S.pid), o = out.find((x) => x.at === at);
    if (o) { if (o.for === names) return false; o.for = names; put("candlesOut." + S.pid, out); return true; }
    return false;
  }
  function openSheet(at, focusAdd) {
    closeSheet();
    const r = findRec(at); if (!r) return;
    const { c } = r, H = S.H, dead = c.kind === "fjetur";
    const el = document.createElement("div");
    el.className = "sheet qr-sheet" + (dead ? " dead" : "");
    el.innerHTML = `<div class="sheet-card qr-card" role="dialog" aria-modal="true" aria-label="${dead ? "Për të fjeturit" : "Për të gjallët"}">
      <div class="qr-sh-head">
        <span class="qr-mf${r.out ? " off" : ""}" aria-hidden="true"><i></i></span>
        <div class="qr-sh-t"><p class="qr-sh-kind">${dead ? "Për të fjeturit" : "Për të gjallët"}</p>
          <p class="qr-sh-left">${r.out ? "U shua" : leftText(c)}</p></div>
        <button type="button" class="icon-btn qr-x" aria-label="Mbyll">${H.icon("close")}</button>
      </div>
      ${r.out ? "" : `<span class="qr-li-bar big"><i style="transform:scaleX(${(1 - burnOf(c)).toFixed(4)})"></i></span>`}
      <label for="qrNames">Emrat</label>
      <textarea id="qrNames" rows="4" maxlength="4000" placeholder="${dead ? "Gjyshi Kristo\nNëna Maria…" : "Nëna ime\nGjergji…"}">${H.esc(namesOf(c).join("\n"))}</textarea>
      ${dead ? `<p class="qr-chips-t">Data e fjetjes</p><div class="qr-dates"></div>` : ""}
      <p class="qr-chips-t">Qëllimi</p><div class="qr-why sh" role="group" aria-label="Qëllimi">${whyHTML(c.why)}</div>
      <div class="qr-sh-act">
        <a class="btn glass" href="${prayHref(c.kind)}">${H.icon("cross")}<span>${prayName(c.kind)}</span></a>
        ${r.out ? `<button type="button" class="btn primary" data-relight>${H.icon("candle")}<span>Ndize përsëri</span></button>`
          : `<button type="button" class="btn primary" data-save><span>Ruaj</span></button>`}
      </div>
      <div class="qr-del"><button type="button" class="qr-del-b" data-del>${H.icon("close")}<span>Fshi qirin</span></button>
        <div class="qr-del-ask" hidden><span>Të fshihet qiriri?</span><button type="button" class="btn glass" data-delno>Jo</button><button type="button" class="btn qr-yes" data-delyes>Fshije</button></div></div></div>`;
    document.body.appendChild(el);
    S.sheet = el; kick();
    const ta = el.querySelector("textarea");
    if (focusAdd) { ta.value = ta.value ? ta.value.replace(/\s*$/, "\n") : ""; setTimeout(() => { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }, 260); }
    const dts = el.querySelector(".qr-dates");
    const buildDates = () => {
      if (!dts) return;
      const mem = memMap(H), td = dkey(Date.now());
      dts.innerHTML = H.names(ta.value).slice(0, 12).map((n) => `<div class="qr-dt"><span>${H.esc(n)}</span><input type="date" data-n="${H.esc(n)}" value="${H.esc(mem[n] || "")}" max="${td}" aria-label="Data e fjetjes: ${H.esc(n)}"></div>`).join("");
    };
    buildDates();
    if (dts) dts.addEventListener("change", (e) => { const i = e.target.closest("input[data-n]"); if (!i) return; memSet(H, i.dataset.n, i.value); H.haptic(6); renderToday(); });
    el.querySelector(".qr-why.sh").addEventListener("click", (e) => {
      const b = e.target.closest(".qr-wc"); if (!b) return;
      const cur = (findRec(at) || { c: {} }).c.why, w = cur === b.dataset.w ? "" : b.dataset.w;
      setWhyRec(at, w);
      el.querySelectorAll(".qr-why.sh .qr-wc").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.w === w)));
      renderList(); const f = S.flames.get(String(at)); const rr = findRec(at); if (f && rr) f.el.setAttribute("aria-label", labelW(rr.c));
    });
    let saveT = 0;
    const commit = (quiet) => { clearTimeout(saveT); const ch = setNames(at, ta.value); if (ch && !quiet) H.toast("U ruajt"); if (ch) { renderList(); const f = S.flames.get(String(at)); if (f) { const rr = findRec(at); if (rr) f.el.setAttribute("aria-label", labelW(rr.c)); } } return ch; };
    ta.addEventListener("input", () => { clearTimeout(saveT); saveT = setTimeout(() => { commit(true); buildDates(); }, 700); });
    el.addEventListener("click", (e) => {
      if (e.target === el || e.target.closest(".qr-x")) { commit(false); closeSheet(); return; }
      if (e.target.closest("[data-save]")) { if (!commit(false)) H.toast("U ruajt"); closeSheet(); return; }
      if (e.target.closest("[data-del]")) { el.querySelector("[data-del]").hidden = true; el.querySelector(".qr-del-ask").hidden = false; H.haptic(8); return; }
      if (e.target.closest("[data-delno]")) { el.querySelector("[data-del]").hidden = false; el.querySelector(".qr-del-ask").hidden = true; return; }
      if (e.target.closest("[data-delyes]")) { removeRec(at); return; }
      if (e.target.closest("[data-relight]")) { commit(true); closeSheet(); relight(at); return; }
      if (e.target.closest("a[href]")) { commit(true); closeSheet(); }
    });
    S.sheetCommit = () => commit(true);
  }
  /* ---------- Heshtja: vetëm flaka në errësirë, me kohëmatës e ekran të zgjuar ---------- */
  let SIL = null;
  function openSilence() {
    if (!S || SIL) return;
    const H = S.H, el = document.createElement("div");
    el.className = "sheet qr-sil";
    el.innerHTML = `<canvas class="qr-sil-cv" aria-hidden="true"></canvas>
      <div class="qr-sil-ui on"><button type="button" class="icon-btn qr-sil-x" aria-label="Mbyll">${H.icon("close")}</button>
        <div class="qr-sil-foot"><p class="qr-sil-t" aria-live="polite"></p>
          <div class="qr-sil-chips" role="group" aria-label="Koha">${[1, 3, 5, 10].map((m) => `<button type="button" class="qr-chip" data-m="${m}" aria-pressed="false">${m} min</button>`).join("")}</div></div></div>`;
    document.body.appendChild(el);
    const ui = el.querySelector(".qr-sil-ui"), tEl = el.querySelector(".qr-sil-t");
    SIL = { el, cv: el.querySelector("canvas"), raf: 0, seed: Math.random() * 99, end: 0, done: false, wake: null, uiT: 0, iv: 0, H, offs: [] };
    S.sil = true; kick();
    const sl = SIL, ctx = sl.cv.getContext("2d");
    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, isLite() ? 1 : 1.5), W = el.clientWidth || innerWidth, Hh = el.clientHeight || innerHeight;
      sl.W = W; sl.Hh = Hh; sl.dpr = dpr; sl.cv.width = Math.round(W * dpr); sl.cv.height = Math.round(Hh * dpr);
    };
    const draw = (t) => {
      const c = ctx, W = sl.W, Hh = sl.Hh; if (!W) return;
      c.setTransform(sl.dpr, 0, 0, sl.dpr, 0, 0); c.globalCompositeOperation = "source-over";
      c.fillStyle = "#050302"; c.fillRect(0, 0, W, Hh);
      const still = reduced(), n1 = still ? 0 : fbm(t * 1.25 + sl.seed), n2 = still ? 0 : fbm(t * 7.3 + sl.seed * 3.1);
      const gust = still ? 0 : clamp((vn(t * 0.23 + sl.seed * 1.7) - 0.7) * 3.3, 0, 1);
      const lean = (still ? 0 : fbm(t * 0.37 + sl.seed * 5.3) * 0.1 + n2 * 0.035 * (1 + gust * 3));
      const fh = Math.min(W, Hh) * 0.34 * (1 + 0.06 * n1 + 0.04 * n2), fw = fh * 0.36, wl = fh * 0.13, x = W / 2, y = Hh * 0.6;
      c.globalCompositeOperation = "lighter";
      const r = Math.max(W, Hh) * 0.85, g = c.createRadialGradient(x, y - fh * 0.4, 0, x, y - fh * 0.4, r);
      g.addColorStop(0, `rgba(255,150,60,${(0.2 + 0.03 * n1).toFixed(3)})`); g.addColorStop(0.45, "rgba(255,110,36,.05)"); g.addColorStop(1, "rgba(255,90,30,0)");
      c.fillStyle = g; c.fillRect(0, 0, W, Hh);
      c.globalCompositeOperation = "source-over";
      const tip = drawWick(c, x, y, wl, lean * 0.6, 1, 0, false);
      drawFlame(c, tip.x, tip.y + wl * 0.55, fh, fw, lean, 1 + 0.05 * n2, false, 1);
    };
    const frame = (ts) => {
      sl.raf = 0; if (SIL !== sl) return;
      draw(ts / 1000);
      if (!reduced() && !document.hidden) sl.raf = requestAnimationFrame(frame);
    };
    const start = () => { if (sl.raf) cancelAnimationFrame(sl.raf); sl.raf = 0; if (reduced()) draw(0); else sl.raf = requestAnimationFrame(frame); };
    const fmt = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ":" + pad2(s % 60); };
    const tick = () => {
      if (!sl.end) { tEl.textContent = ""; return; }
      const left = sl.end - Date.now();
      if (left <= 0) {
        if (!sl.done) { sl.done = true; tEl.textContent = "U krye"; el.querySelectorAll(".qr-chip").forEach((b) => b.setAttribute("aria-pressed", "false")); H.haptic([30, 90, 30]); showUi(); }
      } else tEl.textContent = fmt(left);
    };
    const showUi = () => { ui.classList.add("on"); clearTimeout(sl.uiT); sl.uiT = setTimeout(() => ui.classList.remove("on"), 4500); };
    const wakeReq = async () => { try { if (navigator.wakeLock && !sl.wake) { sl.wake = await navigator.wakeLock.request("screen"); sl.wake.addEventListener("release", () => { sl.wake = null; }); } } catch (e) { /* */ } };
    const on2 = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); sl.offs.push(() => t.removeEventListener(ev, fn, o)); };
    on2(el, "click", (e) => {
      if (e.target.closest(".qr-sil-x")) { closeSilence(); return; }
      const b = e.target.closest("[data-m]");
      if (b) {
        const on = b.getAttribute("aria-pressed") === "true";
        el.querySelectorAll("[data-m]").forEach((x) => x.setAttribute("aria-pressed", "false"));
        sl.done = false;
        if (on) sl.end = 0; else { b.setAttribute("aria-pressed", "true"); sl.end = Date.now() + (+b.dataset.m) * 60000; }
        H.haptic(8); tick(); showUi(); return;
      }
      showUi();
    });
    on2(document, "keydown", (e) => { if (e.key === "Escape") closeSilence(); });
    on2(document, "visibilitychange", () => { if (!document.hidden) { wakeReq(); start(); tick(); } });
    on2(window, "resize", () => { size(); start(); }, { passive: true });
    size(); start(); wakeReq(); showUi();
    sl.iv = setInterval(tick, 500);
    H.haptic(10);
  }
  function closeSilence() {
    const sl = SIL; if (!sl) return;
    SIL = null;
    cancelAnimationFrame(sl.raf); clearInterval(sl.iv); clearTimeout(sl.uiT);
    sl.offs.forEach((f) => { try { f(); } catch (e) { /* */ } });
    try { sl.wake && sl.wake.release(); } catch (e) { /* */ }
    sl.el.remove();
    if (S) { S.sil = false; kick(); }
  }
  function removeRec(at) {
    const all = S.H.store.get("candles." + S.pid, []);
    S.H.store.set("candles." + S.pid, all.filter((x) => !(x && x.at === at)));
    put("candlesOut." + S.pid, outAll(S.pid).filter((x) => x.at !== at));
    S.H.sync();
    S.sheetCommit = null;
    closeSheet();
    S.flames.delete(String(at));
    buildStage(); renderList();
    S.H.haptic(10); S.H.toast("Qiriri u fshi");
  }
  function closeSheet() {
    if (!S || !S.sheet) return;
    try { S.sheetCommit && S.sheetCommit(); } catch (e) { /* */ }
    const el = S.sheet; S.sheet = null; S.sheetCommit = null;
    el.classList.add("closing");
    setTimeout(() => el.remove(), 200);
    kick();
  }
  async function relight(at) {
    const r0 = findRec(at); if (!r0) return;
    const my = S, d = r0.c.d === "s" ? "s" : "p";
    if (!(await pay({ [itemOf(d)]: 1 })) || S !== my) return;
    const r = findRec(at); if (!r) return;
    put("candlesOut." + S.pid, outAll(S.pid).filter((x) => x.at !== at));
    const rec = saveNew(r.c.for || "", r.c.kind, r.c.why, true, d, r.c.k || "");
    startNew(rec);
  }
  function startNew(rec) {
    if (reduced()) { buildStage(); renderList(); S.H.toast("Qiriri u ndez"); S.H.haptic([10, 40, 22]); return; }
    S.pending.add(rec.at);
    buildStage(); renderList();
    const f = S.flames.get(String(rec.at));
    try { S.stage.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) { /* */ }
    setTimeout(() => { if (S && f && f.st === "unlit") { measure(); armTaper(f, true); } }, 380);
  }

  /* ---------- ndërveprimi ---------- */
  function on(t, ev, fn, o) { t.addEventListener(ev, fn, o); S.offs.push(() => t.removeEventListener(ev, fn, o)); }
  function wire() {
    const { H, box } = S;
    on(S.draft, "input", () => { H.store.set("candleDraft." + S.pid, S.draft.value); syncChips(); });
    on(S.whyEl, "click", (e) => {
      const b = e.target.closest(".qr-wc"); if (!b) return;
      S.why = S.why === b.dataset.w ? null : b.dataset.w; syncWhy(); H.haptic(6);
    });
    on(S.toolsEl, "click", (e) => {
      if (e.target.closest("[data-sil]")) openSilence();
      else if (e.target.closest("[data-again]")) { S.askAgain = true; renderTools(); }
      else if (e.target.closest("[data-againno]")) { S.askAgain = false; renderTools(); }
      else if (e.target.closest("[data-againyes]")) relightAll();
    });
    on(S.todayEl, "click", (e) => {
      const nb = e.target.closest("[data-nd]"), mb = e.target.closest("[data-mem]");
      const name = nb ? nb.dataset.nd : mb ? mb.dataset.mem : ""; if (!name || (nb || mb).disabled) return;
      try { S.stage.scrollIntoView({ block: "center", behavior: reduced() ? "auto" : "smooth" }); } catch (err) { /* */ }
      ((my) => pay({ [itemOf(S.design)]: 1 }).then((ok) => { if (ok && S === my) startNew(saveNew(name, mb ? "fjetur" : "gjalle", null, true)); }))(S);
    });
    on(box,"fs-candle-skin",()=>{ if(!S || S.box!==box)return; S.design="p";H.store.set("candleDesign."+S.pid,"p");syncDsg();if(S.ghost)buildStage(); });
    on(window,"fs-holiday",()=>{if(!S||S.box!==box)return;box.querySelectorAll(".qr-dsg [data-d]").forEach(b=>{const v=b.querySelector("small"),C=window.FSCoins;if(v&&C)v.innerHTML=C.priceChip(itemOf(b.dataset.d))+(C.holidayFree?.()?"":C.invChip(itemOf(b.dataset.d)));});if(S.ghost)buildStage();});
    box.querySelectorAll(".qr-dsg [data-d]").forEach((b) => on(b, "click", () => {
      if (S.design === b.dataset.d) return;
      S.design = b.dataset.d; H.store.set("candleDesign." + S.pid, S.design); syncDsg(); H.haptic(6);
      if (S.ghost) buildStage();
    }));
    on(S.chipsEl, "click", (e) => {
      const b = e.target.closest(".qr-chip"); if (!b) return;
      const n = b.dataset.n, k = n.toLowerCase(), l = H.names(S.draft.value), i = l.findIndex((x) => x.toLowerCase() === k);
      if (i >= 0) l.splice(i, 1); else l.push(n);
      S.draft.value = l.join("\n"); H.store.set("candleDraft." + S.pid, S.draft.value); syncChips(); H.haptic(6);
    });
    box.querySelectorAll(".qr-kind [data-k]").forEach((b) => on(b, "click", () => {
      if (b.getAttribute("aria-checked") === "true") return;
      H.setKind(b.dataset.k);
      box.querySelectorAll(".qr-kind [data-k]").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
      const dead = b.dataset.k === "fjetur";
      box.querySelector('label[for="qrFor"]').textContent = dead ? "Për prehjen e kujt?" : "Për kë lutesh?";
      S.draft.placeholder = dead ? "Gjyshi Kristo\nNëna Maria…" : "Nëna ime\nGjergji…";
      box.querySelector("#qrForm").classList.toggle("k-dead", dead);
      renderChips(b.dataset.k);
      if (S.ghost) buildStage();
    }));
    on(box.querySelector("#qrForm"), "submit", async (e) => {
      e.preventDefault();
      S.draft.blur();
      const names = H.names(S.draft.value).join(", ").slice(0, 4000), my = S;
      if (!(await pay({ [itemOf(S.design)]: 1 })) || S !== my) return;
      if (S.ghost) {
        const f = S.flames.get("ghost"); if (f) f.paid = true;
        try { S.stage.scrollIntoView({ block: "center", behavior: reduced() ? "auto" : "smooth" }); } catch (err) { /* */ }
        if (reduced()) { ignite(f); return; }
        // ruhet menjëherë; qiri-ndezësi afrohet vetë
        const rec = saveNew(names, H.kind(), S.why);
        S.flames.delete("ghost"); f.key = String(rec.at); f.el.dataset.at = rec.at; S.flames.set(f.key, f);
        f.el.classList.remove("ghost"); S.ghost = false; S.stage.classList.remove("qr-empty"); if (/^[a-z]{3,12}$/.test(rec.k || "")) f.el.classList.add("k-" + rec.k);
        S.live = H.list().slice().sort((a, b) => a.at - b.at);
        renderList();
        armTaper(f, false); setTimeout(autoLight, 450);
        return;
      }
      startNew(saveNew(names, H.kind(), S.why));
    });
    // prekja e një qiriri: i pandezur → ndizet; i ndezur → emrat; i shuar → ndize përsëri
    let lp = null;
    on(S.tiers, "pointerdown", (e) => {
      const el = e.target.closest(".qr-c"); if (!el) return;
      clearTimeout(lp); lp = setTimeout(() => { lp = null; const f = S.flames.get(el.dataset.at); if (f && f.st === "unlit") { S.target = f; if (!S.taper) armTaper(f, false); autoLight(); H.haptic(6); } }, 520);
    });
    const cancelLp = () => { clearTimeout(lp); lp = null; };
    on(S.tiers, "pointerup", cancelLp); on(S.tiers, "pointercancel", cancelLp); on(S.tiers, "pointerleave", cancelLp);
    on(S.tiers, "contextmenu", (e) => { if (e.target.closest(".qr-c")) e.preventDefault(); });
    on(S.tiers, "click", (e) => {
      const el = e.target.closest(".qr-c"); if (!el) return;
      const f = S.flames.get(el.dataset.at); if (!f) return;
      if (f.st === "unlit") { S.target = f; if (!S.taper) armTaper(f, false); autoLight(); return; }
      if (f.key !== "ghost") openSheet(+f.key, false);
    });
    on(S.listEl, "click", (e) => {
      const o = e.target.closest("[data-open]"), a = e.target.closest("[data-add]");
      if (o) openSheet(+o.dataset.open, false);
      else if (a) openSheet(+a.dataset.add, true);
    });
    // tërhiqe qiri-ndezësin me gisht te fitili
    const T = S.taperEl;
    let drag = null;
    on(T, "pointerdown", (e) => {
      if (!S.taper || S.taper.busy) return;
      e.preventDefault(); e.stopPropagation();
      clearTimeout(S.autoT);
      S.taper.tw = null; S.taper.home = false;
      const s = S.stage.getBoundingClientRect();
      drag = { id: e.pointerId, dx: S.taper.x - (e.clientX - s.left), dy: S.taper.y - (e.clientY - s.top), s };
      S.taper.drag = true;
      try { T.setPointerCapture(e.pointerId); } catch (err) { /* */ }
      T.classList.add("held"); S.hint.classList.remove("on");
      kick();
    });
    on(T, "pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      e.preventDefault();
      placeTaper(clamp(e.clientX - drag.s.left + drag.dx, 8, S.W - 8), clamp(e.clientY - drag.s.top + drag.dy, 30, S.Hh - 10));
    });
    const up = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag = null; if (S.taper) S.taper.drag = false; T.classList.remove("held");
      if (S.target && S.target.st === "unlit") { if (S.target.key !== "ghost") S.autoT = setTimeout(autoLight, 2400); else setTimeout(() => { if (S && S.target && S.target.st === "unlit" && S.taper && !S.taper.drag) { S.taper.home = true; tweenTaper(S.rest, 600); S.hint.classList.add("on"); } }, 1600); }
    };
    on(T, "pointerup", up); on(T, "pointercancel", up);
    // pjerrësia e telefonit
    on(window, "deviceorientation", (e) => { if (e.gamma != null) S.tilt = e.gamma; }, { passive: true });
    on(document, "visibilitychange", () => { if (!document.hidden) tick(); kick(); });
    on(document, "keydown", (e) => { if (e.key === "Escape" && S.sheet) closeSheet(); });
    on(window, "resize", measure, { passive: true });
    if ("IntersectionObserver" in window) {
      S.io = new IntersectionObserver((en) => { S.visible = en.some((x) => x.isIntersecting); kick(); });
      S.io.observe(S.stage);
    }
    if ("ResizeObserver" in window) { S.ro = new ResizeObserver(() => measure()); S.ro.observe(S.stage); }
    try { const mq = matchMedia("(prefers-reduced-motion: reduce)"); on(mq, "change", kick); } catch (e) { /* */ }
    S.timers.push(setInterval(tick, 15000));
    // fontet/imazhi mund ta lëvizin paksa kandilarin pas vizatimit të parë
    S.timers.push(setTimeout(measure, 400), setTimeout(measure, 1200));
  }

  function stop() {
    if (!S) return;
    const s = S;
    try { closeSheet(); } catch (e) { /* */ }
    try { closeSilence(); } catch (e) { /* */ }
    s.running = false; cancelAnimationFrame(s.raf);
    clearTimeout(s.autoT); clearTimeout(s.rebuildT);
    s.timers.forEach((t) => { clearInterval(t); clearTimeout(t); });
    s.offs.forEach((f) => { try { f(); } catch (e) { /* */ } });
    if (s.io) s.io.disconnect(); if (s.ro) s.ro.disconnect();
    S = null;
  }

  window.Qiri = { render, stop, spent, _state: () => S };
})();
