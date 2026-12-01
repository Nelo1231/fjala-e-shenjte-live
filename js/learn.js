/* Fjala e Shenjtë · Personalizimi lokal
   Mëson vetëm nga navigimi (cilat faqe hapen, sa kohë lexohen, cilat zgjerohen). Nuk lexon kurrë shënimet,
   Shqyrtimin, Rrëfimin, të dhënat me PIN apo përmbajtjen e lutjeve. Asgjë nuk del nga pajisja.
   Rezultati ndryshon vetëm paraqitjen (madhësinë, gjendjen, materialin), kurrë rendin apo përmbajtjen. */
(() => {
  "use strict";
  const FX = (window.FX = window.FX || {});
  const get = (k, d) => { try { const v = localStorage.getItem("fs.fx." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem("fs.fx." + k, JSON.stringify(v)); } catch (e) { /* */ } };
  const del = (k) => { try { localStorage.removeItem("fs.fx." + k); } catch (e) { /* */ } };

  // pragjet (të rregullueshme gjatë provave): FX.learnCfg
  const CFG = (FX.learnCfg = Object.assign({ halfLife: 14 * 864e5, minUses: 5, minDays: 3, hyst: 8, cooldown: 24 * 3600e3, dwellCap: 10 * 60e3, maxItems: 120 }, get("cfg", {})));
  // zonat që nuk mësohen kurrë
  const PRIVATE = /^(shenime|rrefimi|shqyrtimi|autori|au-|kungimi\/rrefim|cilesimet)/;
  // Long-term learning uses public navigation categories only. No private page, item ID or text is stored.
  const publicKeys = new Set("lexo kisha kreu leximet biblioteka sherbesat etrit kinema gazeta gazetat harta imazhet kalendari transmetime lajme shkolla programi ikona".split(" "));
  const mayLearn = key => publicKeys.has(key);
  let testPid = null;
  const pid = () => testPid || (() => { try { return JSON.parse(localStorage.getItem("fs.profile") || '"p1"'); } catch (e) { return "p1"; } })();
  const K = (m) => `learn.${pid()}.${m}`;
  const now = () => Date.now();
  const dayId = (t) => Math.floor(t / 864e5);
  const bin = (t) => Math.floor(new Date(t).getHours() / 4);   // 6 dritare të ditës
  const decay = (v, dt) => v * Math.pow(0.5, dt / CFG.halfLife);
  const enabled = () => get("auto", true) !== false;

  function read(m) { return get(K(m), { it: {}, at: now() }); }
  function write(m, d) {
    const ks = Object.keys(d.it);
    if (ks.length > CFG.maxItems) ks.sort((a, b) => d.it[a].t - d.it[b].t).slice(0, ks.length - CFG.maxItems).forEach((k) => delete d.it[k]);
    set(K(m), d);
  }
  function bump(m, key, open, deep, dwell) {
    if (!enabled() || !mayLearn(key) || PRIVATE.test(key)) return;
    const d = read(m), t = now();
    const x = d.it[key] || (d.it[key] = { n: 0, m: 0, w: 0, t, h: [0, 0, 0, 0, 0, 0], ds: [], p: 0 });
    const dt = t - x.t;
    x.n = decay(x.n, dt) + (open || 0); x.m = decay(x.m, dt) + (deep || 0); x.w = decay(x.w, dt) + Math.min(dwell || 0, CFG.dwellCap) / 60000;
    if (open) { x.h[bin(t)] += 1; const di = dayId(t); if (!x.ds.includes(di)) x.ds = [...x.ds, di].slice(-6); }
    x.t = t; d.last = key; d.lastAt = t;
    write(m, d);
  }

  /* ---------- Sinjalet nga navigimi ---------- */
  const groups = () => (window.FSX && window.FSX.groups) || {};
  const groupOf = (seg) => { const G = groups(); for (const g in G) if (G[g][1].some((x) => x[0].split("/")[0] === seg)) return g; return null; };
  const navMod = () => { const b = document.querySelector('.nav-btn[aria-current="page"]'); return b ? (b.dataset.go === "pelqyerat" ? "miat" : b.dataset.go) : "kreu"; };
  let cur = null, visStart = 0, acc = 0;
  const flush = () => { if (!cur) return; if(cur.owner!==pid()){cur=null;acc=0;return;} if (visStart) acc += now() - visStart; visStart = document.hidden ? 0 : now(); if (acc > 4000) { bump(cur.m, cur.k, 0, acc > 20000 ? 0.5 : 0, acc); if (cur.g) bump(cur.m, cur.g, 0, 0, acc); } acc = 0; };
  document.addEventListener("visibilitychange", () => { if (!cur) return; if (document.hidden) { acc += visStart ? now() - visStart : 0; visStart = 0; } else visStart = now(); });
  addEventListener("pagehide", flush);

  /* ---------- Rezultati i prioritetit (0–100) ---------- */
  function score(m, key, ctx) {
    if (!mayLearn(key)) return 0;
    const d = read(m), x = d.it[key];
    const vals = Object.values(d.it), t = now();
    const tot = vals.reduce((s, v) => s + v.n, 0);
    const days = new Set(vals.flatMap((v) => v.ds)).size;
    // fillimi i ftohtë: pa besueshmëri, vetëm konteksti i çastit
    const conf = tot >= CFG.minUses && days >= CFG.minDays ? Math.min(1, tot / (CFG.minUses * 3)) : 0;
    const ctxV = ctx != null ? ctx : contextOf(key);
    if (!x || !conf || !enabled()) return 100 * 0.1 * ctxV;
    const mx = (f) => Math.max(1e-6, ...vals.map(f));
    const R1 = decay(x.n, t - x.t) / mx((v) => decay(v.n, t - v.t));
    const M = decay(x.m, t - x.t) / mx((v) => decay(v.m, t - v.t) || 1e-6);
    const A = decay(x.w, t - x.t) / mx((v) => decay(v.w, t - v.t) || 1e-6);
    const C = d.last === key ? Math.pow(0.5, (t - d.lastAt) / (2 * 864e5)) : 0;
    const E = x.p > 0 ? 1 : 0;
    const hs = x.h.reduce((a, b) => a + b, 0) || 1, T = x.h[bin(t)] / hs;
    const s = 100 * (0.27 * R1 + 0.18 * (M || 0) + 0.13 * (A || 0) + 0.15 * C + 0.1 * E + 0.1 * ctxV + 0.07 * T);
    return s * conf + 100 * 0.1 * ctxV * (1 - conf);
  }
  // konteksti i çastit (pa histori): orët e shërbesave → Shërbesat; pjesa tjetër e ditës → Shkrimi
  function contextOf(key) {
    const h = new Date().getHours(), dow = new Date().getDay();
    if (key === "sherbesat") return (h >= 5 && h < 10) || (h >= 16 && h < 20) || dow === 0 ? 0.6 : 0.2;
    if (key === "leximet") return 0.5;
    return 0.1;
  }
  /* Qëndrueshmëria: e zgjedhura ndryshon vetëm kur tjetra e kalon me ≥ hyst pikë dhe ka kaluar pushimi */
  function stable(m, slot, fallback, ranked) {
    const k = `comp.${pid()}.${m}.${slot}`, c = get(k, null), t = now();
    const best = ranked[0];
    if (!c) { set(k, { v: best[0], at: t }); return best[0]; }
    const curS = (ranked.find((r) => r[0] === c.v) || [c.v, -1])[1];
    if (curS < 0) { set(k, { v: best[0], at: t }); return best[0]; }
    if (best[0] !== c.v && best[1] - curS >= CFG.hyst && t - c.at >= CFG.cooldown) { set(k, { v: best[0], at: t }); return best[0]; }
    return c.v;
  }

  FX.learn = {
    module: navMod,
    favorite(key,on) { if(mayLearn(key))this.pref(navMod(),key,on?1:0); },
    score, stable, privateRoute(hash) { return !mayLearn(String(hash || "").replace(/^#\/?/, "").split("/")[0]); },
    visit(hash, view) {
      flush();
      const seg = String(hash || "").replace(/^#\/?/, "").split("/")[0] || "kreu";
      if (!mayLearn(seg) || PRIVATE.test(seg)) { cur = null; return; }
      const m = view === "feed" ? "kreu" : navMod();
      const g = m === "lexo" ? groupOf(seg) : null;
      bump(m, seg, 1, g ? 0.4 : 0, 0);
      if (g) bump(m, g, 0.6, 1, 0);   // hapja e një libri brenda grupit = ndërveprim kuptimplotë për grupin
      cur = { m, k: seg, g, owner:pid() }; acc = 0; visStart = document.hidden ? 0 : now();
    },
    pref(m, key, v) { if (!mayLearn(key) || !enabled()) return; const d = read(m); const x = d.it[key]; if (x) { x.p = v; write(m, d); } else { bump(m, key, 0, 0, 0); const e = read(m); e.it[key].p = v; write(m, e); } },
    // provat: profile sintetike, të ndara plotësisht nga profilet e vërteta
    usePid(id) { testPid = id || null; },
    simulate(id, events) { const old = testPid; testPid = id; const t0 = now(); events.forEach(([m, key, open, deep, dwell, daysAgo]) => { const d = read(m); const x = d.it[key] || (d.it[key] = { n: 0, m: 0, w: 0, t: t0, h: [0, 0, 0, 0, 0, 0], ds: [], p: 0 }); x.n += open || 0; x.m += deep || 0; x.w += (dwell || 0) / 60000; x.h[bin(t0)] += open || 0; const di = dayId(t0) - (daysAgo || 0); if (!x.ds.includes(di)) x.ds.push(di); d.last = key; d.lastAt = t0; write(m, d); }); testPid = old; },
    reset(all) {
      Object.keys(localStorage).forEach((k) => { if (all ? /^fs\.fx\.(learn|comp)\./.test(k) : k.startsWith(`fs.fx.learn.${pid()}.`) || k.startsWith(`fs.fx.comp.${pid()}.`)) localStorage.removeItem(k); });
    },
  };

  /* ---------- Cilësimet: «Përvoja dhe personalizimi» ---------- */
  const sw = (id, label, on, sub) => `<label class="fx-row" for="${id}"><span><b>${label}</b>${sub ? `<small>${sub}</small>` : ""}</span><input type="checkbox" class="fx-sw" id="${id}"${on ? " checked" : ""}></label>`;
  FX.settingsHtml = () => {
    const q = get("quality", "auto");
    const Q = [["auto", "Automatike"], ["high", "E lartë"], ["simple", "E thjeshtë"], ["min", "Minimale"]];
    return `<section class="set-sec glass fx-set"><h2 class="set-h"><svg><use href="#i-gear"/></svg>Përvoja dhe personalizimi</h2>
      ${sw("fxAuto", "Personalizimi automatik", get("auto", true) !== false, "Paraqitja përshtatet me përdorimin tënd, vetëm në këtë pajisje")}
      ${sw("fxColors", "Ngjyrat sipas përmbajtjes", get("colors", true) !== false, "Fotot dhe ikonat ngjyrosin atmosferën përreth tyre")}
      ${sw("fxFluid", "Animacionet fluide", get("fluid", true) !== false, "Sipërfaqet lindin dhe lidhen si lëng")}
      ${sw("fxReduce", "Redukto lëvizjet", !!get("reduce", false))}
      <div class="fx-row fx-q"><span><b>Cilësia grafike</b></span><div class="seg" role="radiogroup" aria-label="Cilësia grafike">${Q.map(([k, t]) => `<button type="button" role="radio" data-fxq="${k}" aria-checked="${q === k}">${t}</button>`).join("")}</div></div>
      <div class="fx-acts"><button type="button" class="btn" id="fxReset">Rivendos personalizimin</button><button type="button" class="btn ghost" id="fxWipe">Fshi historikun e personalizimit</button></div>
      <p class="set-note fx-confirm" id="fxConfirm" hidden></p></section>`;
  };
  FX.bindSettings = (root, toast) => {
    const say = (m) => (toast ? toast(m) : 0);
    const $ = (s) => root.querySelector(s);
    if (!$(".fx-set")) return;
    const on = (id, k, reload) => { const el = $("#" + id); el && el.addEventListener("change", () => { set(k, el.checked); say("U ruajt"); if (reload) setTimeout(() => location.reload(), 350); }); };
    on("fxAuto", "auto"); on("fxColors", "colors", true); on("fxFluid", "fluid", true); on("fxReduce", "reduce");
    root.querySelectorAll("[data-fxq]").forEach((b) => b.addEventListener("click", () => { set("quality", b.dataset.fxq); root.querySelectorAll("[data-fxq]").forEach((x) => x.setAttribute("aria-checked", String(x === b))); say("U ruajt"); setTimeout(() => location.reload(), 350); }));
    // konfirmimi brenda faqes (pa dialog): prek dy herë
    const conf = $("#fxConfirm");
    const ask = (btn, msg, act) => btn && btn.addEventListener("click", () => {
      if (btn.dataset.sure) { act(); conf.hidden = true; btn.dataset.sure = ""; return; }
      btn.dataset.sure = "1"; conf.hidden = false; conf.textContent = msg;
      setTimeout(() => { btn.dataset.sure = ""; conf.hidden = true; }, 5000);
    });
    ask($("#fxReset"), "Prek sërish për ta rivendosur. Shënimet, të preferuarat dhe progresi i leximit nuk preken.", () => { FX.learn.reset(false); say("Personalizimi u rivendos"); });
    ask($("#fxWipe"), "Prek sërish për të fshirë historikun e personalizimit të të gjitha profileve në këtë pajisje.", () => { FX.learn.reset(true); say("Historiku u fshi"); });
  };
})();
