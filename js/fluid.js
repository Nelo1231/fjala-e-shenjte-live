/* Fjala e Shenjtë · Fluid
   Ora e përbashkët, sustat, gjeometria organike (sytha, qafa të lëngshme), kompozimi adaptiv dhe mbrojtja e përmbajtjes.
   Lëvizjet e faqeve, shtresave dhe njoftimeve i bën Rrjedha (js/rrjedha.js); këtu nuk ka kalime të dyta.
   Punon vetëm kur <html class="fx">. Përmbajtja (tekstet, ikonat, fotot) nuk deformohet kurrë: lëviz vetëm
   shtresa dekorative (SVG me aria-hidden, pa prekje). Kur çelësi fs.fx.fluid është fikur, ky skedar nuk bën asgjë. */
(() => {
  "use strict";
  const R = document.documentElement;
  const FX = (window.FX = window.FX || {});
  const lsGet = (k, d) => { try { const v = localStorage.getItem("fs.fx." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem("fs.fx." + k, JSON.stringify(v)); } catch (e) { /* */ } };
  FX.get = lsGet; FX.set = lsSet;
  /* ---------- Telefonat e dobët: <html class="lite"> ----------
     Vendoset një herë në nisje: ≤4 bërthama ose ≤4 GB kujtesë, ose kuadro të ngadalta në sekondat e para
     (kjo e fundit ruhet te fs.fx.liteAuto për nisjet e tjera). Detyrimi: localStorage fs.fx.lite = 1 (gjithmonë) / 0 (kurrë).
     Në lite: pa morfim me clip-path, pa materiale që lëvizin, pa susta; hapjet/mbylljet ≤160 ms vetëm me transform. */
  (() => {
    let force = null;
    try { const v = localStorage.getItem("fs.fx.lite"); if (v === "1" || v === "true") force = true; else if (v === "0" || v === "false") force = false; } catch (e) { /* */ }
    const on = (v) => { R.classList.toggle("lite", !!v); FX.lite = !!v; };
    if (force != null) { on(force); return; }
    const nv = navigator, weak = (nv.hardwareConcurrency || 8) <= 4 || (nv.deviceMemory || 8) <= 4;
    let seen = false; try { seen = localStorage.getItem("fs.fx.liteAuto") === "1"; } catch (e) { /* */ }
    on(weak || seen);
    if (weak || seen) return;
    // 3 s kuadro pas ngarkimit: mediana > 24 ms ose më shumë se një e katërta e kuadrove > 50 ms → lite
    const start = () => setTimeout(() => {
      if (document.visibilityState !== "visible") return;
      const ds = []; let last = 0; const t0 = performance.now();
      const judge = () => {
        if (ds.length < 20) return;
        const q = ds.slice().sort((a, b) => a - b), med = q[q.length >> 1], long = ds.filter((d) => d > 50).length / ds.length;
        if (med > 24 || long > 0.25) { on(true); try { localStorage.setItem("fs.fx.liteAuto", "1"); } catch (e) { /* */ } }
      };
      const f = (t) => { if (last) ds.push(t - last); last = t; if (t - t0 < 3000) requestAnimationFrame(f); else judge(); };
      requestAnimationFrame(f);
    }, 1200);
    if (document.readyState === "complete") start(); else addEventListener("load", start, { once: true });
  })();
  const lite = () => R.classList.contains("lite");
  if (!R.classList.contains("fx")) { FX.active = false; return; }
  FX.active = true;

  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const f1 = (n) => Math.round(n * 10) / 10;
  const mqRM = matchMedia("(prefers-reduced-motion: reduce)");
  FX.reduced = () => mqRM.matches;   // animacionet fluide janë gjithmonë të ndezura (pa opsion në aplikacion)

  /* ---------- Cilësia grafike: gjithmonë e plotë ---------- */
  FX.q = 2; R.dataset.fxq = 2;

  /* ---------- Ora e përbashkët: një rAF i vetëm, ndalet kur gjithçka qetësohet ----------
     ?fxslow=6 (ose FX.clock.slow(6)) ngadalëson çdo lëvizje; FX.clock.pause()/step(ms) për të parë frame-t e ndërmjetme. */
  const Clock = (() => {
    const tasks = new Set();
    let raf = 0, last = 0, paused = false;
    let slow = +(new URLSearchParams(location.search).get("fxslow") || lsGet("slow", 1)) || 1;
    function frame(t) {
      raf = 0;
      const raw = last ? Math.min(64, t - last) : 16.7; last = t;
      const dt = raw / slow;
      for (const f of [...tasks]) { let keep = true; try { keep = f(dt) !== false; } catch (e) { keep = false; console.warn("[fx]", e); } if (!keep) tasks.delete(f); }
      if (tasks.size && !paused) raf = requestAnimationFrame(frame); else last = 0;
    }
    const kick = () => { if (!raf && !paused && tasks.size) raf = requestAnimationFrame(frame); };
    return {
      add(f) { tasks.add(f); kick(); return () => tasks.delete(f); },
      slow(n) { slow = Math.max(1, +n || 1); lsSet("slow", slow); return slow; },
      get factor() { return slow; },
      pause() { paused = true; if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; },
      resume() { paused = false; kick(); },
      step(ms = 16.7) { for (const f of [...tasks]) if (f(ms) === false) tasks.delete(f); },
      get busy() { return tasks.size; },
    };
  })();
  FX.clock = Clock;

  /* ---------- Susta afër amortizimit kritik (k 260 · c 31 · m 0.9): pa kërcim, me shpejtësi të ruajtur ---------- */
  class Spring {
    constructor(x, o = {}) { this.x = x; this.t = x; this.v = 0; this.k = o.k || 260; this.c = o.c || 31; this.m = o.m || 0.9; this.eps = o.eps || 0.002; }
    to(t) { this.t = t; return this; }
    set(x) { this.x = this.t = x; this.v = 0; return this; }
    step(dt) {
      if (FX.reduced()) { this.x = this.t; this.v = 0; return true; }
      let s = dt / 1000;
      while (s > 1e-6) { const h = Math.min(s, 1 / 240); const a = (-this.k * (this.x - this.t) - this.c * this.v) / this.m; this.v += a * h; this.x += this.v * h; s -= h; }
      if (Math.abs(this.x - this.t) < this.eps && Math.abs(this.v) < this.eps * 8) { this.x = this.t; this.v = 0; return true; }
      return false;
    }
  }
  FX.Spring = Spring;

  /* ---------- Gjeometria organike ---------- */
  // drejtkëndësh me qoshe të vazhdueshme (squircle i përafërt)
  function rr(x, y, w, h, r) {
    w = Math.max(w, 0.2); h = Math.max(h, 0.2);
    const a = Math.min(Math.max(r, 0) * 1.2, w / 2, h / 2), k = a * 0.64, X = x + w, Y = y + h;
    return `M${f1(x + a)} ${f1(y)}H${f1(X - a)}C${f1(X - a + k)} ${f1(y)} ${f1(X)} ${f1(y + a - k)} ${f1(X)} ${f1(y + a)}V${f1(Y - a)}C${f1(X)} ${f1(Y - a + k)} ${f1(X - a + k)} ${f1(Y)} ${f1(X - a)} ${f1(Y)}H${f1(x + a)}C${f1(x + a - k)} ${f1(Y)} ${f1(x)} ${f1(Y - a + k)} ${f1(x)} ${f1(Y - a)}V${f1(y + a)}C${f1(x)} ${f1(y + a - k)} ${f1(x + a - k)} ${f1(y)} ${f1(x + a)} ${f1(y)}Z`;
  }
  FX.rr = rr;
  // Kornizat e drejtimit: u përgjatë buzës së prindit, v jashtë saj. Pasqyrimi kthen në koordinata ekrani.
  const MAPS = {
    down: (E) => (u, v) => [u, E + v], up: (E) => (u, v) => [u, E - v],
    right: (E) => (u, v) => [E + v, u], left: (E) => (u, v) => [E - v, u],
  };
  // rect ekrani → kornizë (për prindin dhe fëmijën)
  function toFrame(dir, P, C) {
    if (dir === "down") return { E: P.y + P.h, pu0: P.x, pu1: P.x + P.w, c: { u0: C.x, u1: C.x + C.w, v0: C.y - (P.y + P.h), v1: C.y + C.h - (P.y + P.h), r: C.r } };
    if (dir === "up") return { E: P.y, pu0: P.x, pu1: P.x + P.w, c: { u0: C.x, u1: C.x + C.w, v0: P.y - (C.y + C.h), v1: P.y - C.y, r: C.r } };
    if (dir === "right") return { E: P.x + P.w, pu0: P.y, pu1: P.y + P.h, c: { u0: C.y, u1: C.y + C.h, v0: C.x - (P.x + P.w), v1: C.x + C.w - (P.x + P.w), r: C.r } };
    return { E: P.x, pu0: P.y, pu1: P.y + P.h, c: { u0: C.y, u1: C.y + C.h, v0: P.x - (C.x + C.w), v1: P.x - C.x, r: C.r } };
  }
  /* Tensioni sipërfaqësor adaptiv: pragu i lidhjes varet nga përmasat, hapësira, shpejtësia dhe marrëdhënia.
     Histerezë: lidhet poshtë 0.78·pragut, këputet mbi pragun. Qafa hollohet gradualisht para këputjes. */
  const REL = { attached: 1.35, bridged: 1, detached: 0.72, nested: 1.2 };
  function waist(st, gap, size, speed, rel, room) {
    const thr = (0.3 * size + 7) * (REL[rel] || 1) * (1 + Math.min(0.6, speed / 1400)) * clamp(room / 60, 0.6, 1.2);
    const x = gap / thr;
    if (st.on && x > 1) st.on = false; else if (!st.on && x < 0.78) st.on = true;
    if (!st.on) return 0;
    const base = Math.min(size * 0.26, 16);
    return Math.max(0.35, base * Math.pow(1 - sm(0, 1, x), 1.25));
  }
  /* Syth me qafë: prindi në v<0 (buza te v=0), fëmija te [v0,v1]. Kthen d për mbushje dhe për konturin (i hapur). */
  function bud(dir, P, C, hw) {
    const F = toFrame(dir, P, C), m = MAPS[dir](F.E), c = F.c;
    const w = c.u1 - c.u0, h = c.v1 - c.v0, g = c.v0;
    if (hw <= 0 || g <= 0.5 || w < 1 || h < 1) { const d = rr(C.x, C.y, C.w, C.h, C.r); return { fill: d, stroke: d }; }
    const pa = Math.min(P.r * 1.2, (F.pu1 - F.pu0) / 2);
    const flatC = Math.max(0, w / 2 - 1.5);
    const a = Math.min(c.r * 1.2, flatC - Math.min(hw + 2, w * 0.3), h / 2), k = Math.max(a, 0) * 0.64;
    let uc = (c.u0 + c.u1) / 2;
    uc = clamp(uc, F.pu0 + pa + hw + 2, F.pu1 - pa - hw - 2);
    uc = clamp(uc, c.u0 + a + hw, c.u1 - a - hw);
    const fs = Math.min(g * 0.8 + 3, hw * 1.6 + 6, 22);
    const bw = Math.max(hw, Math.min(hw + fs, uc - (F.pu0 + pa), F.pu1 - pa - uc));
    const cw = Math.max(Math.min(hw, flatC), Math.min(hw + fs, uc - (c.u0 + a), c.u1 - a - uc));
    const vm = g / 2, e = 3;
    const p = (u, v) => { const q = m(u, v); return f1(q[0]) + " " + f1(q[1]); };
    const A = Math.max(a, 0);
    const neckDownL = `M${p(uc - bw, 0)}C${p(uc - bw + (bw - hw) * 0.6, 0)} ${p(uc - hw, vm - g * 0.25)} ${p(uc - hw, vm)}C${p(uc - hw, vm + g * 0.25)} ${p(uc - cw + (cw - hw) * 0.6, g)} ${p(uc - cw, g)}`;
    const loop = `L${p(c.u0 + A, g)}C${p(c.u0 + A - k, g)} ${p(c.u0, g + A - k)} ${p(c.u0, g + A)}L${p(c.u0, c.v1 - A)}C${p(c.u0, c.v1 - A + k)} ${p(c.u0 + A - k, c.v1)} ${p(c.u0 + A, c.v1)}L${p(c.u1 - A, c.v1)}C${p(c.u1 - A + k, c.v1)} ${p(c.u1, c.v1 - A + k)} ${p(c.u1, c.v1 - A)}L${p(c.u1, g + A)}C${p(c.u1, g + A - k)} ${p(c.u1 - A + k, g)} ${p(c.u1 - A, g)}L${p(uc + cw, g)}`;
    const neckUpR = `C${p(uc + cw - (cw - hw) * 0.6, g)} ${p(uc + hw, vm + g * 0.25)} ${p(uc + hw, vm)}C${p(uc + hw, vm - g * 0.25)} ${p(uc + bw - (bw - hw) * 0.6, 0)} ${p(uc + bw, 0)}`;
    const stroke = neckDownL + loop + neckUpR;
    return { fill: stroke + `L${p(uc + bw, -e)}L${p(uc - bw, -e)}Z`, stroke };
  }
  FX.bud = bud; FX.waist = waist; FX.sm = sm;

  /* ---------- Mbrojtja e përmbajtjes (Guard) ----------
     Rajonet e mbrojtura: imazhet, teksti, ikonat, kontrollet. Kontrollohet një herë para kompozimit dhe
     me matematikë të lehtë (drejtkëndësha të ruajtur) gjatë lëvizjes, jo me matje DOM në çdo frame. */
  const Guard = {
    log: [],
    note(kind, el, msg) { this.log.push({ at: Date.now(), kind, msg, el: el && (el.className || el.tagName) }); if (this.log.length > 60) this.log.shift(); },
    overflowX(el) { return el.scrollWidth > el.clientWidth + 1; },
    // fjalë që del jashtë kutisë (fjalë shqipe e gjatë që nuk ndahet): kërkon më shumë gjerësi
    wordFits(el) { if (!el) return true; return el.scrollWidth <= el.clientWidth + 1; },
    lines(el) { if (!el) return 0; const lh = parseFloat(getComputedStyle(el).lineHeight) || 18; return Math.round(el.getBoundingClientRect().height / lh); },
    hit(a, b, pad = 0) { return a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad; },
    page() {
      const pane = $(".pane-list"), w = innerWidth;
      if (document.documentElement.scrollWidth > w + 1) this.note("overflow", document.documentElement, "faqja më e gjerë se ekrani");
      return pane;
    },
  };
  FX.guard = Guard;

  /* ---------- Hyrja në faqe (thirret nga route() te app.js) ---------- */
  let firstArrive = true;
  /* ikonat e shenjta nuk priten kurrë: çdo miniaturë ikone shfaqet e plotë (contain), hapësira mbushet me paletën e saj */
  const ICON_RX = /\/(ikonat_shqiptare|hyjlindesja|krishti|apostujt|ikonat|ikona)\//;
  function protectIcons(root) {
    if (!root) return;
    $$("[style*='background-image']", root).forEach((el) => {
      if (el.classList.contains("reel-bg") || el.dataset.fxp) return;
      const src = el.dataset.ic || el.style.backgroundImage;
      if (!el.closest("[data-artwork=sacred]") && !ICON_RX.test(src || "")) return;
      el.dataset.fxp = "1";
      el.style.backgroundSize = "contain"; el.style.backgroundRepeat = "no-repeat"; el.style.backgroundPosition = "center";
      const url = el.dataset.ic || (/url\(["']?([^"')]+)/.exec(el.style.backgroundImage) || [])[1];
      if (FX.palette && url) FX.palette(url).then((p) => { if (p) el.style.backgroundColor = p.k; });
    });
    $$("img", root).forEach((im) => {
      if (im.dataset.fxp || !im.closest("[data-artwork=sacred]") && !ICON_RX.test(im.getAttribute("src") || im.dataset.src || "")) return;
      if (getComputedStyle(im).objectFit === "cover") { im.dataset.fxp = "1"; im.style.objectFit = "contain"; }
    });
  }
  FX.protectIcons = protectIcons;
  // kartat me ikonë (Ikona e ditës, Sot në Kishë): Deep Glass me ngjyrat e ikonës së tyre
  function tintCards(root) {
    if (!root || !FX.palette || FX.get("colors", true) === false) return;
    $$(".icon-banner, .today-card", root).forEach((c) => {
      if (c.dataset.fxt) return;
      const src = (c.querySelector("[data-ic]") || {}).dataset?.ic || ((c.querySelector("img") || {}).currentSrc) || "";
      if (!src) return;
      c.dataset.fxt = "1";
      FX.palette(src).then((p) => { if (!p) return; c.style.setProperty("--cp1", p.d); c.style.setProperty("--cp2", p.s); c.style.setProperty("--cpd", p.k); c.classList.add("fx-tinted"); });
    });
  }
  // përmbajtja që vjen më vonë (ikona e ditës, lajmet, kartat e ngarkuara) kalon nga e njëjta mbrojtje dhe kompozim
  let mqT = 0;
  const panesMO = new MutationObserver(() => {
    if (mqT) return;
    mqT = requestAnimationFrame(() => {
      mqT = 0;
      [$(".pane-list"), $(".pane-main")].forEach((p) => { if (!p) return; try { const g = groupify(p); if (g) window.FluidHost.mount(g); if (!FX.learn?.privateRoute?.(location.hash)) { protectIcons(p); tintCards(p); idleFix(p); } } catch (e) { /* */ } });
    });
  });
  /* Vetëkorrigjimi i tekstit: asnjë fjali e prerë me «…» ose e fshehur. Teksti që nuk hyn në një rresht
     kalon natyrshëm në disa rreshta (sipërfaqja rritet sipas tij). Miniaturat dekorative përjashtohen. */
  // kontrolli i teksteve të prera mat çdo element: bëhet kur telefoni është i lirë, një herë për çdo valë ndryshimesh
  const idleFix = (p) => { if (p.__uq) return; p.__uq = 1; (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(() => { p.__uq = 0; try { unclip(p); } catch (e) { /* */ } }, { timeout: 1500 }); };
  const UNCLIP_SKIP = ".feed, .gzc-paper, .seg, .nav, input, textarea, select, [aria-hidden='true']";
  function unclip(root) {
    // tekstet e gjata të leximit nuk kanë «…»; kontrolli bëhet vetëm në faqet me kartë (kosto e ulët)
    if (root.getElementsByTagName("*").length > 2500) return;
    const els = root.querySelectorAll("small, span, b, strong, em, p, h1, h2, h3, h4, a, label, i, div"), hit = [];
    for (const el of els) {
      if (el.dataset.fxu || !el.clientWidth || el.scrollWidth <= el.clientWidth + 1) continue;
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 2)) continue;
      if (el.closest(UNCLIP_SKIP)) continue;
      const cs = getComputedStyle(el);
      if (!(cs.textOverflow === "ellipsis" || ((cs.overflowX === "hidden" || cs.overflowX === "clip") && cs.whiteSpace.includes("nowrap")))) continue;
      hit.push(el);
    }
    for (const el of hit) {
      el.dataset.fxu = "1";
      el.style.whiteSpace = "normal"; el.style.textOverflow = "clip"; el.style.overflow = "visible"; el.style.webkitLineClamp = "unset";
      Guard.note("fix", el, "tekst i prerë → disa rreshta");
    }
  }
  FX.unclip = unclip;

  /* Grupet kudo: çdo seksion me titull (titull + dyer/lista) dhe çdo rubrikë e palosshme (details.ks-cat) bëhet një kartë
     grupi. Prekja e kartës shpalos nënfaqet poshtë saj (FluidHost); prekja e një nënfaqeje hap faqen. Origjinalet mbeten
     në vend, të fshehura, me lidhjet, kërkimin dhe veprimet e tyre (nënfaqja thërret elementin origjinal). */
  const G_ITEMS = ":scope > a, :scope > button";
  // ekranet me të dhëna personale nuk ndryshohen (si te FluidHost); Shpirti si faqe lejohet, pa u mësuar
  const G_PRIV = /^(rrefimi|shqyrtimi|shenime|diptiket|kungimi|kanuni|mjekesia|autori|au-|mbrojtesi|emri|sfida|lutja|kathizma)/;
  const gText = (el, sel) => { const n = el.querySelector(sel); return n ? n.textContent.trim().replace(/\s+/g, " ") : ""; };
  const gLabel = (d) => gText(d, "b") || gText(d, "span") || d.textContent.trim().replace(/\s+/g, " ");
  const gIcon = (d) => { const m = d.querySelector(".dm"); if (m) return m.innerHTML; const s = d.querySelector("svg"); return s ? s.outerHTML : ""; };
  const gRel = (d) => { const h = d.getAttribute("href"), real = d.matches("a[href]") && h && h !== "#";   // «#» = lidhje që hapet me JS: veprim, jo rrugë
    return { route: real ? h : "", label: gLabel(d), icon: gIcon(d), invoke: real ? null : () => d.click() }; };
  function gDoor(id, ic, title, sub, rel) {
    const a = document.createElement("a");
    a.className = "door fx-group"; a.href = location.hash || "#/";
    a.innerHTML = `<i class="dm"></i><b></b>${sub ? "<small></small>" : ""}`;
    a.firstChild.innerHTML = ic; a.querySelector("b").textContent = title; if (sub) a.querySelector("small").textContent = sub;
    window.FluidHost.register(a, { id, kind: "navigation", relationships: rel });
    return a;
  }
  function groupify(root) {
    if (!root || !window.FluidHost || G_PRIV.test((location.hash || "").replace(/^#\/?/, ""))) return null;
    const here = (location.hash || "#/").split("?")[0];
    let made = null;
    // A. seksionet: titull + kuti me dyer, të paktën dy seksione në faqe
    const secs = $$("h2.hub-h, h3.hub-h", root).filter((h) => {
      const box = h.nextElementSibling;
      return box && !h.classList.contains("fx-grouped") && box.matches(".doors, .nt-list, .jr-list") && !box.closest(".fx-groups, [data-fluid-preserve]") &&
        !box.querySelector(".v8-unit") && $$(G_ITEMS, box).filter((d) => !d.hidden).length >= 2;
    });
    if (secs.length >= 2) {
      const wrap = document.createElement("div"); wrap.className = "doors fx-groups"; wrap.setAttribute("data-fluid-group", "");
      secs.forEach((h) => {
        const box = h.nextElementSibling, items = $$(G_ITEMS, box).filter((d) => !d.hidden);
        const title = h.textContent.trim().replace(/\s+/g, " ");
        wrap.append(gDoor("grp:" + here + ":" + title, h.querySelector("svg") ? h.querySelector("svg").outerHTML : gIcon(items[0]), title,
          items.map(gLabel).filter(Boolean).join(" · "), items.map(gRel)));
        h.classList.add("fx-grouped"); box.classList.add("fx-grouped");
      });
      secs[0].before(wrap); made = wrap;
    }
    // C. kartat-thirrje (Kinemaja, Argëtohu dhe Mëso, Shërbesat live, Shkolla, Programi): e njëjta logjikë si dyert
    $$(".gzc-list, .kl-list, .nt-list", root).forEach((c) => { if (!c.hasAttribute("data-fluid-group") && !c.closest("[data-fluid-preserve]")) { c.setAttribute("data-fluid-group", ""); made = made || c; } });
    $$("a.kn-cta, a.game-cta, button.mtf-open", root).forEach((a) => { if (a.closest("[data-fluid-group], [data-fluid-preserve]")) return;
      const w = document.createElement("div"); w.className = "doors fx-solo"; w.setAttribute("data-fluid-group", ""); a.before(w); w.append(a); made = made || w; });
    $$(".ch-new", root).forEach((c) => { if (!c.hasAttribute("data-fluid-group")) { c.setAttribute("data-fluid-group", ""); made = made || c; } });
    // B. rubrikat e palosshme (Kisha, Biblioteka): përmbledhja bëhet kartë, lidhjet bëhen nënfaqe
    $$("details.ks-cat", root).forEach((d) => {
      if (d.dataset.grp || d.closest("[data-fluid-preserve]")) return;
      const host = d.parentElement, sum = d.querySelector("summary"); if (!host || !sum) return;
      const items = $$(".site-links > a, .site-links > button, .kl-list > a, .kl-list > button", d);
      if (!items.length) return;
      let wrap = host._fxg;
      if (!wrap || !wrap.isConnected) { wrap = document.createElement("div"); wrap.className = "doors fx-groups"; wrap.setAttribute("data-fluid-group", ""); host.before(wrap); host._fxg = wrap; host.classList.add("fx-grouped-host"); }
      const title = gText(sum, "b") || sum.textContent.trim();
      const ic = sum.querySelector("svg") ? sum.querySelector("svg").outerHTML : "", rel = items.map(gRel);
      const door = gDoor("grp:" + here + ":" + title, ic, title, gText(sum, "small"), rel);
      (wrap._g || (wrap._g = [])).push({ title, ic, rel, door });
      d.dataset.grp = "1"; d.classList.add("fx-grouped");
      // kërkimi (Biblioteka) hap ose fsheh rubrikat origjinale: karta ndjek gjendjen e tyre
      const mirror = () => { door.hidden = d.hidden || d.open; };
      new MutationObserver(mirror).observe(d, { attributes: true, attributeFilter: ["hidden", "open"] }); mirror();
      wrap.append(door); made = wrap;
    });
    // Kisha: «Të reja nga Kisha» dhe «Arkivi» bëhen nënkategori brenda «Kisha jonë» (shtresë mbi shtresë)
    $$(".doors.fx-groups", root).forEach((w) => {
      if (!w._g || w._nested) return;
      const by = (rx) => w._g.find((g) => rx.test(g.title)), main = by(/^Kisha jon/i);
      const kids = [by(/^Të reja nga Kisha/i), by(/^Arkivi/i)].filter(Boolean);
      if (!main || !kids.length) return;
      w._nested = true;
      kids.forEach((g) => { main.rel.push({ route: "", label: g.title, icon: g.ic, children: { title: g.title, sym: g.ic, items: g.rel } }); g.door.classList.add("fx-nested"); });
    });
    return made;
  }
  FX.groupify = groupify;
  [$(".pane-list"), $(".pane-main")].forEach((p) => p && panesMO.observe(p, { childList: true, subtree: true }));
  // lutja, numëruesit, frymëmarrja dhe leximi i shenjtë: sipërfaqe të qeta, pa lëvizje dekorative
  const CALM_RX = /^#\/(komboskini|frymemarrja|lutja|kandili|kendi-lutjes|rrefimi|shqyrtimi|kungimi|kisha-lutjet|read|psaltiri\/|bibla\/|libri\/|lexime\/|sherbesat\/|kathizma|akathist|kanonet\/)/;
  FX.arrive = (hash, view) => {
    try { window.AxLayers?.arrive(); } catch (e) { /* */ }
    const pane = $(".pane-list"), main = $(".pane-main");
    R.classList.toggle("fx-calm", CALM_RX.test(hash || ""));
    [pane, main].forEach((p) => { try { groupify(p); } catch (e) { /* */ } });
    window.FluidHost?.arrive();
    if (!FX.learn?.privateRoute?.(hash)) [pane, main].forEach((p) => { if (p) { try { protectIcons(p); tintCards(p); idleFix(p); } catch (e) { /* */ } } });
    if (FX.ambient) FX.ambient.arrive(view);
    if (FX.learn) FX.learn.visit(hash || "#/", view);
    if (firstArrive) { firstArrive = false; Cover.ready(); }
    Guard.page();
  };

  /* ---------- Shiriti i navigimit: kapsula qëndron mbi skedën aktive ----------
     Pa udhëtim nga skeda e vjetër dhe pa pozicione të mbajtura mend: vendoset menjëherë te skeda e re.
     Matet në koordinatat e faqosjes (offset), pa shkallëzimin e çastit të butonit (pelte e Rrjedhës, shtypja). */
  const Nav = (() => {
    const nav = $(".nav"); if (!nav) return null;
    const cap = document.createElement("span");
    cap.className = "fx-navcap"; cap.setAttribute("aria-hidden", "true");
    nav.append(cap);
    const target = () => {
      const b = $('.nav-btn[aria-current="page"]', nav); if (!b || !b.offsetWidth || b.offsetParent !== nav) return null;
      const ic = $("svg", b) || b, r = ic.getBoundingClientRect(), br = b.getBoundingClientRect();
      if (!r.width || !br.width) return null;
      const bl = b.offsetLeft, bt = b.offsetTop, bw = b.offsetWidth, bh = b.offsetHeight;
      const sx = br.width / bw, sy = (br.height / bh) || sx, iw = r.width / sx, ih = r.height / sy;
      const cx = bl + bw / 2 + (r.left + r.width / 2 - br.left - br.width / 2) / sx;
      const cy = bt + bh / 2 + (r.top + r.height / 2 - br.top - br.height / 2) / sy;
      // kapsula rreth ikonës, gjithmonë brenda butonit (kurrë jashtë ekranit)
      const w = Math.min(iw + 22, bw - 10), l = clamp(cx - w / 2, bl + 4, bl + bw - 4 - w);
      return { l, r: l + w, t: cy - ih / 2 - 3, b: cy + ih / 2 + 3, cx };
    };
    const go = () => {
      const t = target(); if (!t) { cap.style.opacity = "0"; return; }
      cap.style.opacity = "1";
      cap.style.transform = `translate3d(${t.l.toFixed(2)}px,${t.t.toFixed(2)}px,0)`;
      cap.style.width = Math.max(8, t.r - t.l).toFixed(2) + "px"; cap.style.height = Math.max(8, t.b - t.t).toFixed(2) + "px";
    };
    // matet në kuadrin pasues (pas faqes së re), jo mbi faqen e vjetër: një faqosje e vetme
    let goT = 0;
    const soon = () => { if (!goT) goT = requestAnimationFrame(() => { goT = 0; go(); }); };
    new MutationObserver(soon).observe(nav, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
    new ResizeObserver(soon).observe(nav);
    addEventListener("resize", soon);
    soon();
    return { go, target, nav, cap };
  })();
  FX.nav = Nav;

  /* ---------- Kopertina (kurora: rrethi + kryqi, titulli, autori) → aplikacioni ----------
     Kopertina rri sa të hyjë kryqi e pak më shumë, pastaj del qetë, me gjeometrinë e këtij çasti (asnjë pozicion
     i ruajtur): në telefon, ku ka ishull (Rrjedha), kurora tkurret drejt qendrës së tij ndërsa kopertina zbehet;
     pa ishull (ekranet e gjera, ishulli i fshehur), në lite ose me lëvizje të reduktuar, vetëm një zbehje e shkurtër.
     Vetëm transform (shkallëzim uniform) dhe opacity: përmbajtja nuk deformohet. */
  const Cover = (() => {
    // 2.1.2027: hapja e plotë, e qetë (medalja, titulli, emri ≈ 4 s nga vizatimi i parë); rifreskimi brenda së njëjtës hapje: 0,5 s
    const quick = document.documentElement.classList.contains("rihapje"), MIN = quick ? 500 : FX.reduced() ? 1400 : 4000;
    let t0 = -1;   // çasti kur kopertina u pa për herë të parë: vizatimi i parë, ose kuadri i parë pasi u ngarkua kodi
    let sp = null, ready = false, owned = false, gone = false, tm = 0;
    const leave = () => { if (gone) return; gone = true; clearTimeout(tm); exit(); };
    const later = () => { if (!owned || gone || tm || !ready || t0 < 0) return; tm = setTimeout(leave, Math.max(0, MIN * Clock.factor - (performance.now() - t0))); };
    function exit() {
      if (!sp || !sp.isConnected) return;
      sp.style.pointerEvents = "none";
      const f = Clock.factor, end = () => { if (sp.isConnected) { sp.remove(); dispatchEvent(new Event("fs-kopertina-iku")); } };
      const isl = $(".rr-isl.on:not(.dim)"), ir = isl && isl.getBoundingClientRect();
      const crown = $(".splash-crown", sp), cr = crown && crown.getBoundingClientRect();
      const flow = !!(ir && ir.width && cr && cr.width) && !FX.reduced() && !lite();
      const T = (flow ? 950 : quick ? 280 : 700) * f;
      setTimeout(end, T + 400 * f);   // siguria: kopertina nuk mbetet kurrë mbi aplikacion, edhe pa kuadro
      if (!sp.animate) { sp.style.transition = `opacity ${T}ms`; sp.style.opacity = "0"; return; }
      sp.animate([{ opacity: 1 }, { opacity: 0 }], { duration: T, easing: flow ? "ease-in" : "ease-out", fill: "forwards" }).finished.then(end, end);
      if (!flow) return;
      // shkrimet shuhen shpejt aty ku janë; kurora (vetëm shkallëzim uniform) shkon te qendra e ishullit, sa lartësia e tij
      $$(".splash-title, .splash-rule, .splash-by, .splash-pc", sp).forEach((el) => el.animate([{ opacity: 0 }], { duration: 380 * f, easing: "ease-out", fill: "forwards" }));
      const dx = ir.left + ir.width / 2 - (cr.left + cr.width / 2), dy = ir.top + ir.height / 2 - (cr.top + cr.height / 2), s = isl.offsetHeight / cr.height;
      crown.animate([{ transform: "none" }, { transform: `translate(${f1(dx)}px, ${f1(dy)}px) scale(${s.toFixed(4)})` }], { duration: T, easing: "cubic-bezier(.3, .7, .2, 1)", fill: "forwards" });
    }
    return {
      own(el) {
        sp = el; owned = true;
        // prekja e kopertinës e kalon menjëherë; siguria: nuk mbetet kurrë mbi aplikacion
        el.addEventListener("pointerdown", leave, { once: true });
        setTimeout(leave, 7000 * Clock.factor);
        requestAnimationFrame(() => requestAnimationFrame(() => {
          const p = performance.getEntriesByName("first-contentful-paint")[0];
          t0 = p ? p.startTime : performance.now(); later();
        }));
        if (el.dataset.prek) leave();   // u prek para se të ngarkohej kodi
      },
      ready() { ready = true; later(); },
    };
  })();
  FX.cover = Cover;

  /* ---------- Kreu: veprimet e reel-it si flluska që lindin lart nga buza e poshtme ---------- */
  // (vizatohen me CSS; ngjyra e tyre vjen nga ambient.js përmes --fx-k1/--fx-k2)

  /* ---------- Mjet zhvillimi: mënyra e ngadaltë dhe hapat ---------- */
  FX.dev = {
    slow: (n) => Clock.slow(n), pause: () => Clock.pause(), resume: () => Clock.resume(), step: (ms) => Clock.step(ms),
    guard: () => Guard.log.slice(-20),
  };
})();
