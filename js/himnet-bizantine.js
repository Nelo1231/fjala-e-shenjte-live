/* Himne bizantine — vetëm këngë liturgjike, sipas gjuhës dhe korit; nis një himn dhe vazhdon me të tjerët njëri pas tjetrit.
   Lojtari është i njëjti i muzikës (js/music.js → Music.playList): s'ka motor të dytë. Ngarkohet vetëm kur hapet #/himne-bizantine. */
(function () {
  "use strict";

  const LANGS = [["sq", "Shqip"], ["el", "Greqisht"], ["ro", "Rumanisht"], ["ka", "Gjeorgjisht"], ["ru", "Rusisht"], ["sr", "Serbisht"], ["mk", "Maqedonisht"], ["bg", "Bullgarisht"], ["ar", "Arabisht"], ["en", "Anglisht"]];
  const GROUP = { athos: "el" };   // Athos = pjesë e greqishtes
  const MIN = 12, PAGE = 60;
  const fold = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const byz = (v) => v && v.l !== "gr" && (v.b || v.l === "sq" || v.l === "el" || v.l === "athos" || v.l === "ka");
  const langOf = (v) => GROUP[v.l] || v.l;
  let inst = null;

  function render(root, ctx) {
    const M = window.Music, icon = ctx.icon, esc = ctx.esc, gregorian = !!ctx.gregorian;
    const queueOpts = () => ({ shuffle: S.shuffle, isolated: gregorian });
    if (inst) inst.dead = true;
    const S = { lang: "all", perf: "", q: "", shuffle: false, n: PAGE, all: [], list: [] };
    const me = (inst = { dead: false, sync });
    root.innerHTML = `<header class="page-head"><a class="back-btn" href="#/kisha" aria-label="Kthehu">${icon("back")}</a><h1>${gregorian ? "Këngë gregoriane" : "Himne bizantine"}</h1></header>
      <div class="hb">
        <div class="hb-now" id="hbNow" hidden></div>
        <form class="search" id="hbForm" role="search"><span>${icon("search")}</span><input id="hbQ" type="search" placeholder="Kërko himn ose kor…" autocomplete="off" enterkeyhint="search"></form>
        <div class="hb-chips" id="hbLangs" role="tablist"></div>
        <div class="hb-chips"><a class="chip" href="${gregorian ? "#/himne-bizantine" : "#/himne-gregoriane"}">${gregorian ? "Himne bizantine" : "Këngë gregoriane"}</a></div>
        <select class="hb-perf" id="hbPerf" aria-label="Kori ose psalti" hidden></select>
        <div class="hb-acts"><button type="button" class="btn primary grow" id="hbAll">${icon("play")}<span>Luaj të gjitha</span></button><button type="button" class="chip" id="hbShuf" aria-pressed="false">Rastësisht</button></div>
        <p class="hb-n" id="hbN"></p>
        <div class="list hb-list" id="hbList"></div>
        <p class="hb-more"><button type="button" class="btn" id="hbMore" hidden>Më shumë</button></p>
      </div>`;
    const $ = (id) => root.querySelector("#" + id);
    $("hbList").innerHTML = `<p class="muted" style="padding:16px">Po ngarkohen himnet…</p>`;

    const matches = (v) => !S.q || fold(v.t + " " + (v.c || "")).includes(S.q);
    function compute() {
      const base = S.all.filter((v) => (S.lang === "all" || langOf(v) === S.lang));
      S.perfs = new Map(); base.forEach((v) => { if (v.c) S.perfs.set(v.c, (S.perfs.get(v.c) || 0) + 1); });
      if (S.perf && !S.perfs.has(S.perf)) S.perf = "";
      S.list = base.filter((v) => (!S.perf || v.c === S.perf) && matches(v));
    }
    function drawChips() {
      if (gregorian) { $("hbLangs").hidden = true; return; }
      const cnt = {}; S.all.forEach((v) => { const k = langOf(v); cnt[k] = (cnt[k] || 0) + 1; });
      const mk = (k, t, n) => `<button type="button" class="chip${S.lang === k ? " on" : ""}" data-lang="${k}" role="tab" aria-selected="${S.lang === k}">${esc(t)} <small>${n}</small></button>`;
      $("hbLangs").innerHTML = mk("all", "Të gjitha", S.all.length) + LANGS.filter(([k]) => (cnt[k] || 0) >= MIN).map(([k, t]) => mk(k, t, cnt[k])).join("");
    }
    function drawPerf() {
      const sel = $("hbPerf");
      if (S.lang === "all" || S.perfs.size < 2) { sel.hidden = true; return; }
      const arr = [...S.perfs].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      sel.innerHTML = `<option value="">Të gjithë korët dhe psaltët (${arr.length})</option>` + arr.map(([c, n]) => `<option value="${esc(c)}"${S.perf === c ? " selected" : ""}>${esc(c)} (${n})</option>`).join("");
      sel.hidden = false;
    }
    const row = (v, i) => `<button type="button" class="list-item hb-row" data-i="${i}" data-id="${v.id}"${M.current && M.current.id === v.id ? ' aria-current="true"' : ""}>
        <img class="hb-th" src="https://i.ytimg.com/vi/${v.id}/mqdefault.jpg" alt="" width="96" height="54" loading="lazy" decoding="async">
        <span class="lbl"><span class="hb-tt">${esc(v.t)}</span><span class="sub">${esc(v.c || "")}</span></span></button>`;
    function drawList(more) {
      const L = $("hbList");
      if (!more) { L.innerHTML = ""; L.scrollTop = 0; }
      const from = more ? L.children.length : 0, to = Math.min(S.list.length, S.n);
      L.insertAdjacentHTML("beforeend", S.list.slice(from, to).map((v, k) => row(v, from + k)).join(""));
      $("hbN").textContent = S.list.length ? `${S.list.length} himne` : "Asnjë himn";
      const btn = $("hbMore"); btn.hidden = to >= S.list.length; btn.textContent = `Më shumë (${S.list.length - to})`;
      if (!btn.hidden && me.io) { me.io.disconnect(); me.io.observe(btn); }
    }
    function sync() {
      if (me.dead || !root.isConnected) return;
      const cur = M.current, now = $("hbNow"); if (!now) return;   // faqja u mbyll
      if (!cur || (cur.l === "gr") !== gregorian) { now.hidden = true; return; }
      const pl = M.playingNow;
      now.hidden = false;
      now.innerHTML = `<button type="button" class="hb-t" data-act="sheet"><b>${esc(cur.t)}</b>${cur.c ? `<span class="sub">${esc(cur.c)}</span>` : ""}</button>
        <button type="button" class="icon-btn hb-prev" data-act="prev" aria-label="Para">${icon("next")}</button>
        <button type="button" class="icon-btn" data-act="toggle" aria-label="${pl ? "Pauzë" : "Luaj"}">${icon(pl ? "pause" : "play")}</button>
        <button type="button" class="icon-btn" data-act="next" aria-label="Tjetra">${icon("next")}</button>`;
      root.querySelectorAll(".hb-row[aria-current]").forEach((b) => b.removeAttribute("aria-current"));
      const r = root.querySelector(`.hb-row[data-id="${cur.id}"]`); if (r) r.setAttribute("aria-current", "true");
    }
    function refresh() { compute(); drawChips(); drawPerf(); S.n = PAGE; drawList(false); }

    if ("IntersectionObserver" in window) me.io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) more(); }, { rootMargin: "400px" });
    function more() { if (me.dead || !$("hbMore") || $("hbMore").hidden) return; S.n += PAGE; drawList(true); }
    $("hbMore").addEventListener("click", more);
    let tm = 0;
    $("hbQ").addEventListener("input", (e) => { clearTimeout(tm); tm = setTimeout(() => { S.q = fold(e.target.value.trim()); refresh(); }, 150); });
    $("hbForm").addEventListener("submit", (e) => { e.preventDefault(); $("hbQ").blur(); });
    $("hbPerf").addEventListener("change", (e) => { S.perf = e.target.value; S.n = PAGE; compute(); drawList(false); });
    $("hbShuf").addEventListener("click", () => { S.shuffle = !S.shuffle; $("hbShuf").classList.toggle("on", S.shuffle); $("hbShuf").setAttribute("aria-pressed", String(S.shuffle)); M.setShuffle(S.shuffle); });
    $("hbAll").addEventListener("click", () => { if (S.list.length) M.playList(S.list, null, queueOpts()); });
    root.addEventListener("click", (e) => {
      if (me.dead || !$("hbList")) return;
      const lg = e.target.closest("[data-lang]");
      if (lg && root.contains(lg)) { S.lang = lg.dataset.lang; S.perf = ""; refresh(); return; }
      const rw = e.target.closest(".hb-row");
      if (rw) { M.playList(S.list, +rw.dataset.i, queueOpts()); setTimeout(sync, 60); return; }
      const a = e.target.closest("[data-act]");
      if (!a) return;
      if (a.dataset.act === "prev") M.prev(); else if (a.dataset.act === "next") M.next(); else if (a.dataset.act === "toggle") M.toggle(); else if (a.dataset.act === "sheet") M.openSheet();
      setTimeout(sync, 80);
    });

    const source = gregorian ? ctx.gregorianCatalog().then((d) => d && d.videos) : M.loadCatalog();
    source.then((cat) => {
      if (me.dead || !$("hbList")) return;
      S.all = (Array.isArray(cat) ? cat : []).filter((v) => v && /^[\w-]{11}$/.test(v.id || "") && typeof v.t === "string" && (gregorian ? v.l === "gr" : byz(v)) && !M.isBad(v.id));
      if (ctx.lang && LANGS.some(([k]) => k === ctx.lang)) S.lang = ctx.lang;
      refresh(); sync();
    });
    sync();
  }

  if (window.Music) { window.Music.onChange(() => { if (inst) inst.sync(); }); window.Music.onQueue(() => { if (inst) setTimeout(() => inst.sync(), 60); }); }
  window.FSHimne = { render };
})();
