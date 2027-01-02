/* Leximi i Shërbesave: një mekanizëm i vetëm për të gjitha (shërbesat e ditës, Libri i Shërbesave, Pasdarka, Akathisti,
   Kungata, Këndi i Lutjes, Mujoret). Vetëm paraqitje: asnjë shkronjë e tekstit nuk shtohet, hiqet apo ndërrohet vend. */
(function () {
  "use strict";
  const W = window, D = document, R = D.documentElement;
  const $ = (s, r) => (r || D).querySelector(s), $$ = (s, r) => [...(r || D).querySelectorAll(s)];
  const H = () => W.FSVecoriHost, ic = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const calm = () => R.classList.contains("lite") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wideQ = matchMedia("(min-width: 1180px)");
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* kujtesa plot: leximi vazhdon */ } };
  const haptic = (n) => { try { H().haptic(n); } catch (e) { /* */ } };

  const SVC = new Set(["sherbesa-dites", "sherbesa", "pasdarka", "akathisti", "kungata", "kendi-lutjes", "mujoret", "liturgjia", "zbritesoret"]);
  const route = () => location.hash.replace(/\?.*$/, "").replace(/\/+$/, "");
  const isSvc = () => SVC.has((/^#\/([^/]*)/.exec(route()) || [])[1]);
  const UI = ".sd-el-seg, .pr-seg, .nt-bar, .toc-wrap, .kl-toc, .pager, .tp-hero, .art-src, button, select, svg, script, style, .psg-go, .psg-ic";

  /* ===================================================================== 1 · Roli i çdo pjese (një fjalor i vetëm për pamjen) */
  const TON = /^(?:Ting(?:\.|ulli(?:\s|$))|[ἮἯ]χος)/u;
  function role(el) {
    const c = el.classList, t = el.tagName, has = (...n) => n.some((x) => c.contains(x)), ton = () => TON.test(el.textContent.trim());
    if (has("sd-title", "reading-title") || t === "H1") return "titull";
    if (has("sd-date")) return "data";
    if (has("sd-feast")) return "kremte";
    if (has("sd-lexref", "nga-ref", "ref-exact", "prok-ps", "prok-n", "super")) return "vend";
    if (has("sd-tone", "chant-tone", "svc-tone", "mj-tone") || (t === "P" && el.textContent.length < 60 && ton())) return "ting";
    if (has("okto-src", "okto-miss")) return "burim";
    if (has("sd-sub", "okto-sub", "okto-gh", "svc-h") || /^H[4-6]$/.test(t)) return ton() ? "ting" : "nentitull";
    if (has("sd-section", "blk-h") || /^H[23]$/.test(t)) return ton() ? "ting" : "pjese";
    if (has("rub", "blk-rubric", "svc-nt")) return ton() ? "ting" : "rubrike";
    if (has("sd-center", "okto-dox", "svc-dox", "mj-dox", "doxology")) return "qender";
    if (has("sd-hymn", "okto-p")) return "himn";
    if (has("sd-verse", "blk-verse", "prok-v", "svc-vline", "mj-stih")) return "varg";
    return "tekst";
  }
  const PARTS = "h1, h2, h3, h4, h5, h6, p, .vs, .okto-gh, .okto-src";

  /* ===================================================================== 2 · Teksti i thjeshtuar, me kthim te vendi i saktë në faqe */
  const FC = new Map();
  function foldCh(ch) {
    let v = FC.get(ch);
    if (v !== undefined) return v;
    if (/[’‘'`´ʼʹ΄᾽᾿ʻ\u0060\u00ad]/.test(ch)) v = "";
    else {
      v = ch.normalize("NFD").replace(/\p{M}+/gu, "").toLowerCase().replace(/ς/g, "σ");
      if (v && !/[\p{L}\p{N}]/u.test(v)) v = /\p{M}/u.test(ch) ? "" : " ";
    }
    FC.set(ch, v);
    return v;
  }
  const foldStr = (s) => { let o = ""; for (const ch of String(s)) { const v = foldCh(ch); if (v === " " && (!o || o.endsWith(" "))) continue; o += v; } return o; };
  // nyjet e tekstit nën «root» pa pjesët e ndërfaqes; skip: selektor i pjesëve që nuk janë tekst (rolet…)
  function* texts(root, skip) {
    const w = D.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.nodeType === 1 ? (n.matches(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP) : NodeFilter.FILTER_ACCEPT });
    for (let n; (n = w.nextNode());) yield n;
  }
  function flat(root, skip, block) {
    const N = [], ni = [], of = [], out = [];
    let last = "\n", box = null;
    for (const n of texts(root, skip)) {
      if (block) { const b = block(n); if (b === false) continue; if (b !== box) { box = b; if (last !== "\n") { out.push("\n"); ni.push(-1); of.push(0); last = "\n"; } } }
      const t = n.nodeValue, k = N.push(n) - 1;
      for (let i = 0; i < t.length; i++) {
        const v = foldCh(t[i]);
        if (!v || (v === " " && (last === " " || last === "\n"))) continue;
        for (const c of v) { out.push(c); ni.push(k); of.push(i); }
        last = v[v.length - 1];
      }
    }
    return { s: out.join(""), N, ni, of };
  }

  /* ===================================================================== 3 · Psalmi 50, varg për varg
     Fillimet e 20 vargjeve janë vërtetuar me vendet ku vetë burimi e ka të ndarë psalmin në 20 paragrafë (Pasdarka e Madhe, Akathisti,
     Këndi i Lutjes, Mujoret). Ndahet vetëm nëse fillimet dalin me radhë, pas një fjalie të mbyllur; përndryshe teksti lihet si është. */
  const P50 = [
    [["perdelleme o perendi", "perdellyes perdelleme"], ["lame krejt", "lajme krejt"], ["se une e njoh"], ["te ti vetem", "tek ti vetem"], ["se ja tek u zura"], ["se ja tek deshe"], ["sperkatme"], ["beme te degjoj"], ["ktheje fytyren"], ["krijo zemer"],
      ["mos me hidh"], ["jepma prape"], ["do tu mesoj"], ["shpetome prej gjakrash"], ["o zot cel buzet"], ["se po te kishe dashur"], ["therore ndaj"], ["beji te mire"], ["atehere do te te pelqej"], ["atehere do te sjellin"]],
    [["ελεησον με"], ["επι πλειον πλυνον"], ["οτι την ανομιαν"], ["σοι μονω"], ["ιδου γαρ εν ανομιαισ"], ["ιδου γαρ αληθειαν"], ["ραντιεισ"], ["ακουτιεισ"], ["αποστρεψον"], ["καρδιαν καθαραν"],
      ["μη απορριψησ"], ["αποδοσ"], ["διδαξω"], ["ρυσαι"], ["κυριε τα χειλη"], ["οτι ει ηθελησασ"], ["θυσια τω θεω"], ["αγαθυνον"], ["τοτε ευδοκησεισ"], ["τοτε ανοισουσιν"]],
  ];
  const LABEL = ".sd-role, .who, .spk, .vlab, .l-lab, .sd-note, sup, .star";
  const opens = (s, at, L, k) => L[k].some((o) => s.startsWith(o, at));
  const isP50 = (s) => { for (const L of P50) for (let k = 0; k < 20; k++) if (opens(s, 0, L, k)) return k + 1; return 0; };
  // sitë e lirë: shumica e paragrafëve s'ka asnjë fillim vargu të Psalmit 50, ndaj nuk ndahet në nyja
  const near50 = (t) => { const s = foldStr(t); return P50.some((L) => L.some((k) => k.some((o) => s.includes(o)))); };
  function verses50(box) {
    if (box.querySelector(":scope .ps-v")) return box.querySelectorAll(".ps-v").length;
    const raw0 = box.textContent, len = raw0.length;
    if (len < 60 || len > 3200 || !near50(raw0.slice(0, 120))) return 0;
    const F = flat(box, LABEL), s = F.s, L = P50.find((X) => X.some((_, k) => opens(s, 0, X, k)));
    if (!L) return 0;
    const cut = [];
    let k = L.findIndex((_, i) => opens(s, 0, L, i)), at = 0;
    const raw = (i) => F.N[F.ni[i]].nodeValue[F.of[i]];
    // fillimi i vargut: para tij (pas hapësirës) duhet të ketë mbaruar një fjali
    const closed = (i) => {
      let n = F.ni[i], o = F.of[i] - 1;
      for (;;) { if (o < 0) { if (--n < 0) return true; o = F.N[n].nodeValue.length - 1; continue; } const c = F.N[n].nodeValue[o]; if (/\s/.test(c)) { o--; continue; } return /[.;:·!?»”"\u0387\u037e]/.test(c); }
    };
    cut.push([k + 1, 0]);
    for (k++; k < 20; k++) {
      let p = at + 1, hit = -1;
      for (;;) { const q = Math.min(...L[k].map((o) => { const x = s.indexOf(o, p); return x < 0 ? 1e9 : x; })); if (q > 1e8) break; if ((s[q - 1] === " ") && closed(q) && /\p{Lu}/u.test(raw(q))) { hit = q; break; } p = q + 1; }
      if (hit < 0) break;
      cut.push([k + 1, hit]); at = hit;
    }
    if (cut.length < 2) return 0;
    // një varg më i largët del pa ata para tij: radha nuk vërtetohet → teksti lihet i paprekur
    for (let j = k + 1; j < 20; j++) if (L[j].some((o) => { const x = s.indexOf(o, at + 1); return x > 0 && closed(x) && s[x - 1] === " " && o.length > 9; })) return 0;
    const pts = cut.map(([n, i]) => [n, F.N[F.ni[i]], F.of[i]]);
    for (let i = pts.length - 1; i >= 0; i--) {
      const r = D.createRange(), [n, node, o] = pts[i];
      r.setStart(node, o); r.setEnd(box, box.childNodes.length);
      if (i < pts.length - 1) r.setEndBefore(box.querySelector(`.ps-v[data-v="${pts[i + 1][0]}"]`));
      const v = D.createElement("span"); v.className = "ps-v"; v.dataset.v = n; v.style.setProperty("--v", n);
      v.append(r.extractContents()); r.insertNode(v);
    }
    return cut.length;
  }

  // psalmi i plotë greqisht që është tashmë te të dhënat e shërbesave, i ndarë në 20 vargje; null nëse ndarja nuk vërtetohet
  const G50 = new WeakMap();
  function greek50(ps, map) {
    let V = G50.get(map);
    if (V === undefined) {
      V = null;
      for (const k in map) {
        const g = map[k] && map[k].el; if (typeof g !== "string" || g.length < 1200 || g.length > 3000 || !foldStr(g.slice(0, 24)).startsWith("ελεησον με")) continue;
        const b = D.createElement("span"); b.textContent = g;
        if (verses50(b) === 20) { V = $$(".ps-v", b).map((v) => v.textContent.trim()); break; }
      }
      G50.set(map, V);
    }
    const [a, b] = ps.split("-").map(Number);
    return V && a >= 1 && b <= 20 && a <= b ? { el: V.slice(a - 1, b).join(" ") } : null;
  }

  /* ===================================================================== 4 · Kryeradhët e kuqe (dyshkronjëshat shqip mbahen bashkë) */
  const DIG = /^(?:Dh|Gj|Ll|Nj|Rr|Sh|Th|Xh|Zh)/i, INI_MIN = 28;
  const VLAB = /^(?:(?:Para)?varg(?:u|et)?|Στ[ίι]χ(?:ος|οι|\.)?)(?:\s+[IVXL\d]+|\s+\p{L}{1,3}[΄ʹ´']?)?(?:\s*\([^)]*\))?\s*:\s*/iu;
  function initial(box, min) {
    if (box.querySelector(".sd-initial, .ini, .dc")) return;
    const greek = box.lang === "el" || !!box.closest('[lang="el"]');
    for (const n of texts(box, LABEL + ", .ps-v, em.sd-note, .sd-repeat, br")) {
      const t = n.nodeValue, m = /^[^\p{L}\p{N}]*(?:\d+[.)]?\s*)?[^\p{L}\p{N}]*/u.exec(t), at = m ? m[0].length : 0;
      if (at >= t.length) continue;
      // «Vargu:», «Prifti:» të shkruara si tekst i theksuar janë etiketa, jo fillim teksti
      const lab = n.parentElement !== box && n.parentElement.closest("b, strong, i, em");
      if (lab && box.contains(lab) && /:\s*$/.test(lab.textContent) && lab.textContent.length < 32) continue;
      // «Vargu I:» i shkruar brenda tekstit bëhet etiketë; kryeradha i takon fjalës që psalet
      const vl = VLAB.exec(t.slice(at));
      if (vl) {
        const a = at ? n.splitText(at) : n, b = a.splitText(vl[0].length), s = D.createElement("span");
        s.className = "l-lab"; a.before(s); s.append(a);
        if (b.nodeValue) initial(box, min);
        return;
      }
      const g = /^\p{Lu}\p{M}*/u.exec(t.slice(at));
      if (!g || t.slice(at).length + rest(n, box) < min) return;
      const d = !greek && DIG.exec(t.slice(at)), k = d ? 2 : g[0].length;
      const tail = n.splitText(at); tail.splitText(k);
      const s = D.createElement("span"); s.className = "sd-initial"; tail.before(s); s.append(tail);
      return;
    }
  }
  function rest(n, box) { let l = 0; const w = D.createTreeWalker(box, NodeFilter.SHOW_TEXT); w.currentNode = n; while (l < 60 && w.nextNode()) l += w.currentNode.nodeValue.length; return l; }

  /* ===================================================================== 5 · Përgatitja e fletës */
  const seen = new WeakMap(), INI = new Set(["himn", "varg", "tekst", "qender"]);
  const boxes = (el) => { const c = $$(":scope > .sd-el-pc, :scope > .sd-el-gr", el); return c.length ? c : [el]; };
  let S = null;       // gjendja e faqes: { key, pane, roots, U, T, idx, … }
  function dress(root) {
    const t0 = performance.now(); dressAll(root); stats.dress = (stats.dress || 0) + performance.now() - t0;
  }
  function dressAll(root) {
    root.classList.add("fsl");
    // butoni i shënimeve rri pranë zgjedhjes së gjuhës, jo mbi titull
    const nb = root.querySelector(".nt-bar"), sg = nb && root.querySelector(".sd-el-seg");
    if (sg && nb.previousElementSibling !== sg) sg.after(nb);
    let prev = null, pv = 0;
    for (const el of root.querySelectorAll(PARTS)) {
      if (el.closest(".toc-wrap, .art-src, .fsl-ui, summary, .page-head, .tp-hero") || el.classList.contains("kl-cov")) continue;
      const l = el.dataset.l || (el.dataset.l = role(el));
      if (!INI.has(l)) { prev = null; continue; }
      if (el.closest(".art-src")) continue;
      let n = 0;
      for (const b of boxes(el)) {
        if (seen.get(b) === b.firstChild && b.firstChild) continue;
        n = b.textContent.length > 60 ? verses50(b) : 0;
        if (n && b === el) { const V = b.querySelectorAll(".ps-v"); el.dataset.ps = V[0].dataset.v + "-" + V[V.length - 1].dataset.v; }
        if (n) b.querySelectorAll(".ps-v").forEach((v) => initial(v, 8));
        else initial(b, INI_MIN);
        seen.set(b, b.firstChild);
      }
      const pc = el.querySelectorAll(":scope > .sd-el-pc");
      if (pc.length === 2) el.classList.toggle("ps-par", !!pc[0].querySelector(".ps-v") && pc[0].querySelectorAll(".ps-v").length === pc[1].querySelectorAll(".ps-v").length);
      else if (el.classList.contains("ps-par")) el.classList.remove("ps-par");
      // psalmi që burimi e ka tashmë një varg për paragraf: e njëjta pamje
      const t0 = el.textContent, tx = t0.length < 520 && near50(t0) ? foldStr(own(el)) : "", v = tx ? isP50(tx) : 0;
      if (v && prev && v === pv + 1) [[prev, pv], [el, v]].forEach(([x, k]) => { x.classList.add("ps-p"); if (!x.dataset.ps) x.dataset.ps = k + "-" + k; });
      prev = v ? el : null; pv = v;
    }
  }
  // teksti shqip i një pjese (kur ka edhe greqishten në krah), pa emrin e folësit
  function own(el) {
    const c = (el.querySelector('.sd-el-psq, :scope > [lang="sq"]') || el).cloneNode(true);
    c.querySelectorAll(LABEL + ", " + UI).forEach((x) => x.remove());
    return c.textContent.replace(/\s+/g, " ").trim();
  }
  const shut = (el) => { for (let d = el.parentElement && el.parentElement.closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) if (!d.open && !(el.closest("summary") && el.closest("summary").parentElement === d)) return d; return null; };
  const shown = (el) => !shut(el) && el.getClientRects().length > 0;
  // fshehur nga rendi i zgjedhur (një prift / disa), jo nga një palosje
  const off = (el) => !!el.closest("[hidden]") || !!el.closest(R.dataset.pr === "n" ? ".pr-1" : ".pr-n") || (!!el.closest(".svc-nt") && !el.closest(".nt-on"));

  // a duket paneli: stili mjafton, pa detyruar faqosjen e gjithë tekstit para zbukurimit
  const vis = (p) => (p.checkVisibility ? p.checkVisibility() : p.getClientRects().length > 0);
  function roots() {
    const host = H(); if (!host || !isSvc()) return null;
    const app = $(".app"); if (!app || app.dataset.view === "feed") return null;
    // rruga e tregon panelin: duke e pyetur të parin, stilet llogariten një herë të vetme, pas zbukurimit
    const home = /^#?\/?(?:sherbesa-dites|mujoret)\//.test(location.hash) ? "paneList" : "paneMain";
    const all = host.panes().filter(Boolean), ps = [...all.filter((p) => p.id === home), ...all.filter((p) => p.id !== home).reverse()];
    for (const pane of ps) {
      if (pane.id !== home && !vis(pane)) continue;
      let r = $$(".sd-sheet, .el-sheet, .mj-body, .reader > .verses", pane);
      r = r.filter((x) => !r.some((y) => y !== x && x.contains(y)));
      // te librat fleta përfshin edhe titullin që rri mbi tekst
      r = [...new Set(r.map((x) => { const a = x.parentElement; return a && a.matches(".reader:not(.sun-body)") ? a : x; }))];
      if (r.length) return { pane, r };
    }
    return null;
  }

  // titujt: fjala më e gjatë hyn gjithmonë e plotë në kolonën e vet (fjalët nuk ndahen kurrë); të dyja gjuhët mbajnë një madhësi
  const fits = new WeakMap();
  function fit() {
    if (!S) return;
    const sig = S.pane.clientWidth + "|" + (localStorage.getItem("fs-sd-el") || "0") + "|" + getComputedStyle(S.roots[0]).fontSize, L = [];
    for (const r of S.roots) for (const h of r.querySelectorAll('[data-l="titull"], [data-l="pjese"], [data-l="nentitull"]')) if (fits.get(h) !== sig + h.childElementCount) { fits.set(h, sig + h.childElementCount); L.push(h); }
    // paralel, kolonë e ngushtë: edhe paragrafi me një fjalë shumë të gjatë («Gjithmonëvirgjëreshës»)
    for (const r of S.pane.clientWidth < 480 ? S.roots : []) for (const p of r.querySelectorAll("p.sd-el-par")) if (fits.get(p) !== sig) { fits.set(p, sig); if (/[\p{L}\p{M}’']{13,}/u.test(p.textContent)) { p.dataset.fit = "1"; L.push(p); } }
    L.forEach((h) => { if (h.style.fontSize) h.style.fontSize = ""; });
    const W2 = L.map((h) => { let k = 1; for (const b of h.matches(".sd-el-title-par, .sd-el-par") ? h.children : [h]) if (b.clientWidth && b.scrollWidth > b.clientWidth + 1) k = Math.min(k, b.clientWidth / b.scrollWidth); return k < 1 ? parseFloat(getComputedStyle(h).fontSize) * k * .985 : 0; });
    L.forEach((h, i) => { if (W2[i]) h.style.fontSize = Math.max(11, W2[i]).toFixed(1) + "px"; });
  }

  let queued = 0, dirty = false;
  const queue = () => { dirty = true; if (!queued) queued = requestAnimationFrame(run); };
  function run() {
    queued = 0; dirty = false;
    const f = roots();
    if (!f) { if (S) leave(); return; }
    const key = route();
    const fresh = !S || S.key !== key || S.pane !== f.pane;
    if (fresh) { if (S) leave(true); S = { key, pane: f.pane, roots: [], U: null, T: null, idx: null, anchor: null, moved: false }; bindPane(f.pane); }
    const swap = !fresh && f.r[0] !== S.roots[0];
    S.roots = f.r; S.U = S.T = S.idx = null;
    f.r.forEach(dress);
    mo.takeRecords();
    ro.disconnect(); f.r.forEach((x) => ro.observe(x));
    R.dataset.fsl = f.pane.id === "paneMain" ? "liber" : "dite";
    ui(); paint(); fit(); if (fresh) { y0 = f.pane.scrollTop; S.h = f.pane.scrollHeight; }   // matet pas zbukurimit: një faqosje e vetme
    if (fresh) arrive(); else if (swap && S.mark) toMark(S.mark, true);
    if (Q.open) search(true);
  }
  function leave(stay) { save(); closeFind(true); S = null; ro.disconnect(); if (!stay) { delete R.dataset.fsl; delete R.dataset.fslIn; } if (chip) chip.remove(); }

  const mo = new MutationObserver((ms) => { if (ms.some((m) => !(m.target.closest && m.target.closest(".fsl-ui")))) queue(); });

  /* ===================================================================== 6 · Vendi i leximit: lidhet me tekstin, jo me pikselat */
  const POS = "fs-sl-pos", HOURS = 36e5;
  const line = () => (wideQ.matches ? 28 : 74);
  function units() { return S.U || (S.U = S.roots.flatMap((r) => $$("p[data-l], .vs[data-l]", r)).filter((p) => p.dataset.l !== "burim" && shown(p))); }
  function first(list, y) { let a = 0, b = list.length; while (a < b) { const m = (a + b) >> 1; if (list[m].getBoundingClientRect().bottom > y) b = m; else a = m + 1; } return a; }
  const uKey = (p) => (p.dataset.elK && p.dataset.elK !== "-" ? p.dataset.elK : W.FSEl ? W.FSEl.key(p) : foldStr(own(p)).slice(0, 48));
  function anchorNow() {
    if (!S || !S.roots[0] || !S.roots[0].isConnected) return;
    const y = S.pane.getBoundingClientRect().top + line(), U = units(), i = first(U, y), p = U[i];
    if (!p) return;
    const r = p.getBoundingClientRect();
    S.anchor = { p, i, f: Math.max(-.5, Math.min(1, (y - r.top) / Math.max(1, r.height))), gap: Math.max(0, r.top - y) };
  }
  function toAnchor(a) {
    if (!a || !a.p.isConnected || !shown(a.p)) return false;
    const y = S.pane.getBoundingClientRect().top + line(), r = a.p.getBoundingClientRect(), d = a.gap ? r.top - y - a.gap : r.top + a.f * r.height - y;
    if (Math.abs(d) > 1) { S.by = performance.now(); S.pane.scrollTop += d; }
    S.y = S.my = S.pane.scrollTop;
    return true;
  }
  const ro = new ResizeObserver(() => { fit(); if (S && S.moved && S.anchor && S.pane.scrollTop > 8) { toAnchor(S.anchor); } if (S) { S.h = S.pane.scrollHeight; S.T = S.T && S.T.filter((t) => t.el.isConnected); paint(); } });
  let sT = 0;
  function save() {
    clearTimeout(sT);
    if (!S || !S.moved || !S.anchor) return;
    const A = get(POS, {}), y = S.y || 0, a = S.anchor, k = a.p.isConnected || a.k ? (a.k || (a.k = uKey(a.p))) : "";
    if (y < 200) delete A[S.key];
    else if (k) { S.mark = A[S.key] = { k, i: a.i, f: +a.f.toFixed(3), s: S.now || "", t: Date.now(), p: S.pct || 0 }; }
    const ks = Object.keys(A); if (ks.length > 60) ks.sort((x, z) => A[x].t - A[z].t).slice(0, ks.length - 60).forEach((x) => delete A[x]);
    set(POS, A);
  }
  function toMark(m, now) {
    const U = units(); let j = -1;
    for (let d = 0; d < U.length && j < 0; d++) for (const i of d ? [m.i - d, m.i + d] : [m.i]) if (U[i] && uKey(U[i]) === m.k) { j = i; break; }
    if (j < 0) return false;            // teksti ka ndryshuar: nuk hidhemi në një vend të gabuar
    S.anchor = { p: U[j], i: j, f: m.f, gap: 0 }; S.moved = true; S.mark = m;
    toAnchor(S.anchor);
    return true;
  }
  let backTo = "";
  // «Mbrapa» te një shërbesë: a e dimë vendin e lexuar?  look: vetëm pyet, mos lëviz
  function back(look) {
    const k = route(), m = isSvc() && get(POS, {})[k]; if (!m) return false;
    if (!look) { backTo = k; if (S && S.key === k) resume(m); }
    return true;
  }
  function resume(m) {
    const me = S, t0 = performance.now(), go = () => { if (S === me && !(S.touch > t0)) toMark(m); };
    go(); requestAnimationFrame(() => requestAnimationFrame(go)); setTimeout(go, 160); setTimeout(go, 600);
  }
  function arrive() {
    const m = get(POS, {})[S.key], me = S, was = backTo === S.key; backTo = "";
    if (!m || (m.p > 96 && !was)) return;
    if (/\/h\d+$/.test(S.key) || S.pane.querySelector(".focus, .hl")) return;
    const nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    const again = was || (nav && nav.type === "reload" && !arrive.did);
    arrive.did = true;
    if (again || Date.now() - m.t < 3 * HOURS) {
      resume(m);
      if (!again) showChip("Nga fillimi", () => { me.moved = true; me.anchor = null; me.pane.scrollTop = 0; });
    } else if (m.s && Date.now() - m.t < 30 * 24 * HOURS) showChip(`Vazhdo: ${m.s}`, () => toMark(m));
  }

  /* ===================================================================== 7 · Përmbajtja nga vetë shërbesa e ndërtuar */
  function heading(el) {
    if (el.tagName === "SUMMARY") el = el.querySelector(".psg-t > b, b, span") || el;
    const sq = (W.localStorage.getItem("fs-sd-el") !== "1") && el.querySelector('[lang="sq"]'), c = (sq || el).cloneNode(true);
    c.querySelectorAll("svg, button, small, sup, .psg-go").forEach((x) => x.remove());
    return c.textContent.replace(/\s+/g, " ").replace(/\s*\*$/, "").trim();
  }
  function toc() {
    if (S.T) return S.T;
    const out = [], rank = (el) => el.dataset.l === "titull" ? 0 : el.tagName === "SUMMARY" ? 2.5 : el.matches(".okto-gh, .okto-sub") ? 4 : /^H[2-6]$/.test(el.tagName) ? +el.tagName[1] : 3;
    for (const root of S.roots) for (const el of root.querySelectorAll('[data-l="titull"], [data-l="pjese"], [data-l="nentitull"], details.psg > summary, details.lit-read > summary, details.zb-box > summary')) {
      if (el.closest(".sd-prayer, .toc-wrap") || shut(el) || off(el)) continue;
      const t = heading(el); if (!t || /^(Shfaq|Fshih)$/.test(t)) continue;
      const p = out[out.length - 1];
      if (p && p.t === t) { p.el = el.tagName === "SUMMARY" ? p.el : el; continue; }
      out.push({ el, t, r: rank(el) });
    }
    const rk = [...new Set(out.map((x) => x.r))].sort((a, b) => a - b);
    out.forEach((x) => { x.n = Math.min(3, rk.indexOf(x.r) + (rk[0] === 0 ? 0 : 1)); });
    return (S.T = out);
  }
  function go(el, why) {
    for (let d; (d = shut(el));) d.open = true;
    if (el.tagName === "SUMMARY") el.parentElement.open = true;
    S.U = null;
    const P = S.pane, y = P.scrollTop + el.getBoundingClientRect().top - P.getBoundingClientRect().top - line() - (why === "hit" ? P.clientHeight * .22 : 4);
    S.moved = true; S.anchor = null;
    P.scrollTo({ top: Math.max(0, y), behavior: calm() || Math.abs(y - P.scrollTop) > P.clientHeight * 4 ? "auto" : "smooth" });
    if (why !== "hit") { el.setAttribute("tabindex", "-1"); el.focus({ preventScroll: true }); el.classList.add("fsl-here"); setTimeout(() => el.classList.remove("fsl-here"), 1500); }
  }

  /* ===================================================================== 8 · Kërkimi brenda shërbesës */
  const Q = { open: false, q: "", hits: [], i: -1, from: 0 };
  const canHL = () => !!(W.CSS && CSS.highlights && W.Highlight && W.StaticRange);
  function index() {
    if (S.idx) return S.idx;
    const t0 = performance.now(), F = { s: "", N: [], ni: [], of: [] };
    const memo = new Map(), hid = (b) => { let v = memo.get(b); if (v === undefined) memo.set(b, v = off(b)); return v; };
    for (const r of S.roots) {
      const f = flat(r, UI, (n) => { const b = n.parentElement.closest("p, h1, h2, h3, h4, h5, .vs, li, summary, .sd-el-pc, .ps-v") || r; return hid(b) ? false : b; });
      const k = F.N.length; F.s += "\n" + f.s; F.ni.push(-1); F.of.push(0); F.N.push(...f.N);
      for (let i = 0; i < f.ni.length; i++) { F.ni.push(f.ni[i] < 0 ? -1 : f.ni[i] + k); F.of.push(f.of[i]); }
    }
    stats.index = performance.now() - t0; stats.chars = F.s.length;
    return (S.idx = F);
  }
  function search(again) {
    const t0 = performance.now(), q = foldStr(Q.q).trim(), F = index(), hits = [];
    if (q.length >= 2) for (let i = F.s.indexOf(q); i >= 0; i = F.s.indexOf(q, i + q.length)) hits.push([i, i + q.length - 1]);
    Q.hits = hits;
    if (!hits.length) Q.i = -1;
    else if (again && Q.i >= 0) Q.i = Math.min(Q.i, hits.length - 1);
    else {                         // e para nga vendi ku ndodhet lexuesi e poshtë
      const y = S.pane.getBoundingClientRect().top + line(); let a = 0, b = hits.length;
      while (a < b) { const m = (a + b) >> 1; if (rng(hits[m]).getBoundingClientRect().bottom >= y) b = m; else a = m + 1; }
      Q.i = a % hits.length;
    }
    if (canHL()) {
      CSS.highlights.delete("fsl-hit"); CSS.highlights.delete("fsl-cur");
      if (hits.length) CSS.highlights.set("fsl-hit", new Highlight(...hits.slice(0, 4000).map((h) => { const [n, o, m, e] = ends(h); return new StaticRange({ startContainer: n, startOffset: o, endContainer: m, endOffset: e }); })));
    }
    stats.search = performance.now() - t0;
    show(!again);
  }
  const ends = ([a, b]) => { const F = S.idx; return [F.N[F.ni[a]], F.of[a], F.N[F.ni[b]], F.of[b] + 1]; };
  const rng = (h) => { const [n, o, m, e] = ends(h), r = D.createRange(); r.setStart(n, o); r.setEnd(m, e); return r; };
  function show(move) {
    const out = $(".ff-n", find), n = Q.hits.length, short = foldStr(Q.q).trim().length < 2;
    out.textContent = short ? "" : n ? `${Q.i + 1} / ${n}` : "0";
    find.classList.toggle("none", !short && !n);
    $$(".ff-p, .ff-x", find).forEach((b) => { b.disabled = !n; });
    if (!n) return;
    const r = rng(Q.hits[Q.i]);
    if (canHL()) { const h = new Highlight(r); h.priority = 2; CSS.highlights.set("fsl-cur", h); }
    else if (D.activeElement !== inp) { const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    if (!move) return;
    const host = r.startContainer.parentElement; let d; while ((d = shut(host))) d.open = true;
    const P = S.pane.getBoundingClientRect(), b = rng(Q.hits[Q.i]).getBoundingClientRect();
    if (b.top < P.top + 130 || b.bottom > P.bottom - 170) { S.moved = true; S.anchor = null; S.pane.scrollTo({ top: S.pane.scrollTop + b.top - P.top - P.height * .34, behavior: "auto" }); }
  }
  const step = (d) => { if (!Q.hits.length) return; if (!S.idx) search(true); Q.i = (Q.i + d + Q.hits.length) % Q.hits.length; haptic(4); show(true); };
  let find, inp, qT = 0;
  function openFind() {
    ui(); Q.open = true; Q.from = { a: S.anchor, y: S.pane.scrollTop };
    R.dataset.fslFind = "1"; find.hidden = false; inp.focus(); inp.select();
    if (Q.q) search();
  }
  function closeFind(quiet) {
    if (!Q.open) return;
    Q.open = false; delete R.dataset.fslFind; find.hidden = true; Q.hits = []; Q.i = -1;
    if (canHL()) { CSS.highlights.delete("fsl-hit"); CSS.highlights.delete("fsl-cur"); } else try { getSelection().removeAllRanges(); } catch (e) { /* */ }
    if (quiet || !S) { Q.q = ""; if (inp) inp.value = ""; return; }
    const f = Q.from; if (Math.abs(S.pane.scrollTop - f.y) > S.pane.clientHeight * .8) showChip("Kthehu te vendi i mëparshëm", () => { if (!toAnchor(f.a)) S.pane.scrollTop = f.y; });
    $(".fd-s", dock).focus({ preventScroll: true });
  }

  /* ===================================================================== 9 · Veglat që lundrojnë: përmbajtja, kërkimi, pamja */
  let dock, side, chip, sheet, cT = 0;
  function ui() {
    if (dock) return;
    const div = (c, h) => { const e = D.createElement("div"); e.className = c + " fsl-ui"; e.innerHTML = h; D.body.append(e); return e; };
    const app = $(".app"); app.append(div("fsl-veil fsl-veil-t", ""), div("fsl-veil fsl-veil-b", ""));   // brenda faqes: nën shiritin e poshtëm
    dock = div("fsl-dock", `<button type="button" class="fd-c" aria-haspopup="dialog" aria-expanded="false">${ic("list")}<span class="fd-t">Përmbajtja</span></button>
      <button type="button" class="fd-s" aria-label="Kërko në shërbesë">${ic("search")}</button>
      <button type="button" class="fd-a" aria-label="Pamja e leximit" aria-haspopup="dialog">${ic("type")}</button><i class="fd-p" aria-hidden="true"></i>`);
    dock.setAttribute("role", "toolbar"); dock.setAttribute("aria-label", "Veglat e leximit");
    find = D.createElement("form"); find.className = "fsl-find fsl-ui"; find.hidden = true; find.setAttribute("role", "search");
    find.innerHTML = `${ic("search")}<input type="search" aria-label="Kërko në shërbesë" placeholder="Kërko në shërbesë" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false"><output class="ff-n" aria-live="polite"></output>
      <button type="button" class="ff-p" aria-label="Gjetja e mëparshme">${ic("back")}</button><button type="button" class="ff-x" aria-label="Gjetja tjetër">${ic("back")}</button><button type="button" class="ff-c" aria-label="Mbyll kërkimin">${ic("close")}</button>`;
    D.body.append(find); inp = $("input", find);
    inp.dataset.pfown = "0";
    inp.addEventListener("input", () => { Q.q = inp.value; clearTimeout(qT); qT = setTimeout(() => S && Q.open && search(), 90); });
    find.addEventListener("submit", (e) => { e.preventDefault(); if (Q.q !== inp.value) { Q.q = inp.value; search(); } else step(1); });
    find.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; if (b.classList.contains("ff-c")) closeFind(); else step(b.classList.contains("ff-p") ? -1 : 1); });
    find.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); closeFind(); } else if (e.key === "Enter" && e.shiftKey) { e.preventDefault(); step(-1); } });
    dock.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b || !S) return; haptic(6);
      if (b.classList.contains("fd-c")) { if (wideQ.matches) { const v = get("fs-sl-side", true); set("fs-sl-side", !v); paintSide(); } else openToc(); }
      else if (b.classList.contains("fd-s")) openFind();
      else if (W.FSVecori && FSVecori.look) FSVecori.look();
    });
  }
  const tocHtml = () => { const c = active(); return toc().map((x, i) => `<li class="n${x.n}"><button type="button" data-i="${i}"${i === c ? ' aria-current="true"' : ""}>${esc(x.t)}</button></li>`).join(""); };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const active = () => { const T = toc(), y = S.pane.getBoundingClientRect().top + line() + 40; let a = 0, b = T.length; while (a < b) { const m = (a + b) >> 1; if (T[m].el.getBoundingClientRect().top <= y) a = m + 1; else b = m; } return a - 1; };
  // shtresë me hap në histori: butoni «Mbrapa» i telefonit mbyll shtresën, nuk del nga shërbesa
  function openToc() {
    S.T = null; const T = toc(); if (!T.length) return;
    sheet && sheet.remove();
    const back = D.activeElement, el = sheet = D.createElement("div");
    el.className = "fsl-sheet fsl-ui"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "fslTocH");
    el.innerHTML = `<div class="fs-card"><header><i class="fs-grip" aria-hidden="true"></i><h2 id="fslTocH">Përmbajtja</h2><button type="button" class="fs-x" aria-label="Mbyll">${ic("close")}</button></header><ol class="fs-list">${tocHtml()}</ol></div>`;
    D.body.append(el); $(".fd-c", dock).setAttribute("aria-expanded", "true");
    const card = $(".fs-card", el), cur = $("[aria-current]", el) || $("li button", el);
    cur.scrollIntoView({ block: "center" }); cur.focus({ preventScroll: true });
    let done = false, pushed = false, after = null;
    try { history.pushState(Object.assign({}, history.state, { fslToc: 1 }), ""); pushed = true; } catch (e) { /* */ }
    const end = () => {
      if (done) return; done = true;
      removeEventListener("popstate", pop); removeEventListener("hashchange", end); D.removeEventListener("keydown", key, true);
      $(".fd-c", dock).setAttribute("aria-expanded", "false"); el.classList.add("out"); setTimeout(() => el.remove(), calm() ? 0 : 200); if (sheet === el) sheet = null;
      if (after) after(); else if (back && back.isConnected) back.focus({ preventScroll: true });
    };
    const pop = () => { pushed = false; end(); }, close = () => { if (pushed) history.back(); else end(); };
    const key = (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); return; }
      const B = $$("button", el), i = B.indexOf(D.activeElement);
      if (e.key === "Tab") { if (e.shiftKey && i <= 0) { e.preventDefault(); B[B.length - 1].focus(); } else if (!e.shiftKey && i === B.length - 1) { e.preventDefault(); B[0].focus(); } }
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); (B[Math.max(0, Math.min(B.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))]).focus(); }
    };
    addEventListener("popstate", pop); addEventListener("hashchange", end); D.addEventListener("keydown", key, true);
    el.addEventListener("click", (e) => {
      if (e.target === el || e.target.closest(".fs-x")) return close();
      const b = e.target.closest("[data-i]"); if (!b) return;
      const x = T[+b.dataset.i]; haptic(8); after = () => { if (S && x.el.isConnected) go(x.el); }; close();
    });
    // tërheqja poshtë nga koka e mbyll
    const hd = $("header", el); let y0 = null;
    hd.addEventListener("pointerdown", (e) => { if (e.target.closest("button")) return; y0 = e.clientY; hd.setPointerCapture(e.pointerId); card.style.transition = "none"; });
    hd.addEventListener("pointermove", (e) => { if (y0 != null) card.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; });
    const up = (e) => { if (y0 == null) return; const d = e.clientY - y0; y0 = null; card.style.transition = ""; card.style.transform = ""; if (d > 90) close(); };
    hd.addEventListener("pointerup", up); hd.addEventListener("pointercancel", up);
  }
  function paintSide() {
    const on = !!S && wideQ.matches && get("fs-sl-side", true) && toc().length > 3;
    R.classList.toggle("fsl-side-on", on);
    $(".fd-c", dock).setAttribute("aria-expanded", String(on));
    if (!on) { if (side) { side.remove(); side = null; } return; }
    if (!side) {
      side = D.createElement("nav"); side.className = "fsl-side fsl-ui"; side.setAttribute("aria-label", "Përmbajtja"); D.body.append(side);
      side.addEventListener("click", (e) => { const b = e.target.closest("[data-i]"); if (b && S) { const x = toc()[+b.dataset.i]; if (x) go(x.el); } });
    }
    const sig = S.key + "|" + toc().map((x) => x.t).join("|");
    if (side.dataset.sig !== sig) { side.dataset.sig = sig; side.innerHTML = `<h2>Përmbajtja</h2><ol class="fs-list">${tocHtml()}</ol>`; }
  }
  function showChip(t, fn) {
    if (chip) chip.remove(); clearTimeout(cT);
    chip = D.createElement("div"); chip.className = "fsl-chip fsl-ui"; chip.setAttribute("role", "status");
    chip.innerHTML = `<button type="button">${ic("book")}<span>${esc(t)}</span></button><button type="button" class="fc-x" aria-label="Mbyll">${ic("close")}</button>`;
    const me = chip, bye = () => { me.classList.add("out"); setTimeout(() => me.remove(), 220); };
    chip.addEventListener("click", (e) => { if (!e.target.closest(".fc-x") && S) { haptic(8); fn(); } bye(); });
    D.body.append(chip); cT = setTimeout(bye, 9000);
  }

  /* ===================================================================== 10 · Çdo kuadër i lëvizjes: seksioni, përparimi, veglat */
  let raf = 0, y0 = 0, acc = 0;
  function paint() {
    if (!S || !dock) return;
    const P = S.pane, y = P.scrollTop, max = Math.max(1, P.scrollHeight - P.clientHeight), T = toc(), a = T.length ? active() : -1;
    S.pct = Math.round(y / max * 100);
    const now = a >= 0 ? T[a].t : "";
    if (S.now !== now || paint.el !== dock) { S.now = now; paint.el = dock; $(".fd-t", dock).textContent = now || "Përmbajtja"; $(".fd-c", dock).setAttribute("aria-label", now ? `Përmbajtja. Tani: ${now}` : "Përmbajtja"); }
    dock.style.setProperty("--p", (y / max).toFixed(4));
    const pr = P.getBoundingClientRect(), pg = S.roots[0].getBoundingClientRect(), top = pg.top - pr.top, w = Math.round(pg.left) + "," + Math.round(pg.width);
    if (S.w !== w) { S.w = w; $$(".fsl-veil").forEach((v) => { v.style.left = Math.round(pg.left) + "px"; v.style.width = Math.round(pg.width) + "px"; }); }
    if ((top < 30) !== (R.dataset.fslIn === "1")) { if (top < 30) R.dataset.fslIn = "1"; else delete R.dataset.fslIn; }
    paintSide();
    if (side && side.dataset.a !== String(a)) { side.dataset.a = a; const o = $("[aria-current]", side), n = $(`[data-i="${a}"]`, side); if (o) o.removeAttribute("aria-current"); if (n) { n.setAttribute("aria-current", "true"); const s = $(".fs-list", side), r = n.offsetTop - s.offsetTop; if (r < s.scrollTop + 40 || r > s.scrollTop + s.clientHeight - 60) s.scrollTop = r - s.clientHeight / 2; } }
  }
  const bound = new WeakSet();
  function bindPane(P) {
    acc = 0; R.classList.remove("fsl-quiet");
    if (bound.has(P)) return; bound.add(P);
    P.addEventListener("scroll", () => {
      if (!S || S.pane !== P || raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0; if (!S || S.pane !== P || S.key !== route()) return;   // faqja po ndërrohet: vendi i saj mbetet ai i fundit
        const y = S.y = P.scrollTop, d = y - y0; y0 = y;
        // lëvizja jonë njihet me vendin ku e çuam (te telefoni i ngarkuar njoftimi vjen vonë); ndërsa faqja rindërtohet, vendi i vjetër mbetet
        const mine = performance.now() - (S.by || -999) < 120 || Math.abs(y - (S.my == null ? -9 : S.my)) < 1.5, h = P.scrollHeight, grew = h !== S.h; S.h = h;
        if (!mine) { S.my = null; if (y > 8) S.moved = true; if (!S.anchor || !(dirty || grew)) anchorNow(); }
        // poshtë: veglat tërhiqen; lart, në krye ose në fund: kthehen
        acc = d > 0 === acc > 0 ? acc + d : d;
        const end = P.scrollHeight - y - P.clientHeight < 60;
        if (!mine) { if (y < 120 || end || acc < -36) R.classList.remove("fsl-quiet"); else if (acc > 60 && !Q.open) R.classList.add("fsl-quiet"); }
        paint(); clearTimeout(sT); sT = setTimeout(save, 500);
      });
    }, { passive: true });
    ["touchstart", "wheel", "keydown"].forEach((ev) => P.addEventListener(ev, () => { if (S) S.touch = performance.now(); }, { passive: true }));
    // prekja mbi tekst (jo mbi një lidhje, buton a përzgjedhje) sjell ose largon veglat
    P.addEventListener("click", (e) => { if (S && S.pane === P) { S.U = S.T = S.idx = null; requestAnimationFrame(paint); if (!e.defaultPrevented && !e.target.closest("a, button, summary, input, select, label, [role=button]") && e.target.closest(".fsl") && !String(getSelection()) && P.scrollTop > 120) R.classList.toggle("fsl-quiet"); } });
    P.addEventListener("toggle", () => { if (S) { S.U = S.T = S.idx = null; } }, true);
  }

  /* ===================================================================== 11 · Rreshtat e shërbesës te «Pamja e leximit» */
  const LK0 = { m: "n", wake: false, calm: false };
  const lk = () => Object.assign({}, LK0, get("fs-sl-look", {}));
  let lock = null;
  async function wake() {
    const want = lk().wake && !!S && !D.hidden && "wakeLock" in navigator;
    try { if (want && !lock) { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); } else if (!want && lock) { const l = lock; lock = null; await l.release(); } } catch (e) { lock = null; }
  }
  function applyLook() { const l = lk(); R.dataset.fslM = l.m; R.classList.toggle("fsl-calm", !!l.calm); wake(); }
  function lookRows() {
    if (!S) return null;
    const l = lk(), row = (t, h) => `<div class="vc-rd-row"><span>${t}</span>${h}</div>`;
    const mirror = (sel, k) => { const s = $(sel, S.pane); return s ? `<div class="vc-seg" role="radiogroup" aria-label="${k === "gj" ? "Gjuha" : "Rendi"}">${$$("button", s).map((b, i) => `<button type="button" role="radio" data-fl="${k}" data-v="${i}" aria-checked="${b.getAttribute("aria-pressed") === "true"}"${b.lang ? ` lang="${b.lang}"` : ""}>${esc(b.textContent.trim())}</button>`).join("")}</div>` : ""; };
    const sw = (k, t, on) => row(t, `<button type="button" class="fl-sw" role="switch" data-fl="${k}" aria-checked="${on}" aria-label="${t}"><i></i></button>`);
    const g = mirror(".sd-el-seg", "gj"), p = mirror(".pr-seg", "pr");
    return {
      top: (g ? row("Gjuha", g) : "") + (p ? row("Rendi", p) : ""),
      end: row("Anët", `<div class="vc-seg" role="radiogroup" aria-label="Anët">${[["s", "Të ngushta"], ["n", "Normale"], ["w", "Të gjera"]].map(([v, t]) => `<button type="button" role="radio" data-fl="m" data-v="${v}" aria-checked="${l.m === v}">${t}</button>`).join("")}</div>`)
        + ("wakeLock" in navigator ? sw("wake", "Ekrani i ndezur", l.wake) : "") + sw("calm", "Vetëm teksti", l.calm),
      click(b, el) {
        const k = b.dataset.fl, v = b.dataset.v; haptic(6);
        if (k === "gj" || k === "pr") { const s = $(k === "gj" ? ".sd-el-seg" : ".pr-seg", S.pane), t = s && $$("button", s)[+v]; if (t) t.click(); $$(`[data-fl="${k}"]`, el).forEach((x) => x.setAttribute("aria-checked", String(x === b))); return; }
        const n = lk();
        if (k === "m") { n.m = v; $$('[data-fl="m"]', el).forEach((x) => x.setAttribute("aria-checked", String(x === b))); } else { n[k] = !n[k]; b.setAttribute("aria-checked", String(n[k])); }
        set("fs-sl-look", n); applyLook();
      },
    };
  }

  /* ===================================================================== Nisja */
  const stats = {};
  function start() {
    applyLook();
    H().panes().forEach((p) => p && mo.observe(p, { childList: true, subtree: true }));
    const app = $(".app"); if (app) new MutationObserver(queue).observe(app, { attributes: true, attributeFilter: ["data-mode", "data-view"] });
    addEventListener("hashchange", () => { if (S && S.key !== route()) { save(); queue(); } }, true);
    addEventListener("pagehide", save);
    D.addEventListener("visibilitychange", () => { if (D.hidden) save(); wake(); });
    wideQ.addEventListener && wideQ.addEventListener("change", () => S && paint());
    new MutationObserver(() => { if (S) { S.U = S.T = S.idx = null; requestAnimationFrame(paint); } }).observe(R, { attributes: true, attributeFilter: ["data-pr"] });
    D.addEventListener("keydown", (e) => {
      if (!S || e.defaultPrevented || sheet || $(".vc-sheet")) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f" && !e.shiftKey && !e.altKey) { e.preventDefault(); openFind(); }
      else if (e.key === "Escape" && Q.open) closeFind();
    });
    queue();
  }
  W.FSLexo = Object.freeze({ back, prep: (sh) => { if (isSvc()) dress(sh.closest(".fsl") || sh); }, greek50, split50: (t) => { const b = D.createElement("span"); b.textContent = t; return verses50(b) > 1 ? $$(".ps-v", b).map((v) => v.textContent.trim()) : []; }, rows: lookRows, on: () => !!S, stats, verses50, initial, fold: foldStr, open: openToc, find: openFind, mark: () => S && S.mark, save });
  let tries = 0;
  const boot = () => { if (H()) { try { start(); } catch (e) { console.warn("[lexo]", e); } } else if (tries++ < 400) setTimeout(boot, 25); };
  boot();
})();
