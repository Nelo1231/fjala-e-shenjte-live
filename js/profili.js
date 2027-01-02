/* Fjala e Shenjtë — PROFILI (si te TikTok): emri e profilet, numrat, skedat e të pëlqyerave dhe shënimet;
   Cilësimet hapen vetëm nga këtu (ingranazhi). Të dhënat merren nga app.js përmes urës window.FSProfiliHost
   (likes.<pid>, notes.<pid>, candles.<pid>): asnjë format nuk ndryshon, asgjë nuk dërgohet në rrjet. */
(() => {
  "use strict";
  const host = () => window.FSProfiliHost || null;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const attr = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const svg = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;

  /* ---------- fotoja e profilit: vetëm në këtë telefon (fs.pf.photo.<pid>), kurrë në rrjet ---------- */
  const PH_RX = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
  function photo(id) {
    try { const v = JSON.parse(localStorage.getItem("fs.pf.photo." + id) || "null"); return typeof v === "string" && PH_RX.test(v) ? v : ""; } catch (e) { return ""; }
  }
  // përmbajtja e avatarit (foto ose shkronja e parë): edhe për çipin «Unë ▾» dhe listën e profileve te app.js
  function ava(id, name) {
    const p = photo(id);
    return p ? `<img class="pf-ph" src="${p}" alt="">` : attr(String(name || "").slice(0, 1).toUpperCase());
  }
  function pickPhoto(H, done) {
    const inp = document.createElement("input");
    inp.type = "file"; inp.accept = "image/*"; inp.hidden = true;
    document.body.append(inp);
    inp.addEventListener("change", () => {
      const f = inp.files && inp.files[0];
      inp.remove();
      if (!f) return;
      if (f.type && !/^image\//.test(f.type)) return H.toast("Kjo nuk është foto");
      if (f.size > 30 * 1024 * 1024) return H.toast("Fotoja është shumë e madhe");
      const url = URL.createObjectURL(f), im = new Image();
      im.onload = () => {
        try {
          const s = Math.min(im.naturalWidth, im.naturalHeight);
          if (!s) throw new Error("bosh");
          const c = document.createElement("canvas"); c.width = c.height = 320;
          const g = c.getContext("2d");
          g.imageSmoothingQuality = "high";
          g.drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s, 0, 0, 320, 320);
          const d = c.toDataURL("image/jpeg", 0.85);
          if (!PH_RX.test(d)) throw new Error("jpeg");
          const id = H.pid();
          H.store.set("pf.photo." + id, d);
          if (photo(id) !== d) throw new Error("ruajtja");
          H.toast("Fotoja u vendos"); done();
        } catch (e) { H.toast("Fotoja nuk u ruajt"); }
        URL.revokeObjectURL(url);
      };
      im.onerror = () => { URL.revokeObjectURL(url); H.toast("Kjo foto nuk hapet"); };
      im.src = url;
    });
    inp.click();
  }
  // fleta e vogël e avatarit
  function avaSheet(H, done) {
    $(".pf-as")?.remove();
    const has = !!photo(H.pid());
    const el = document.createElement("div");
    el.className = "pf-as"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
    el.innerHTML = `<div class="pf-as-card">
      <button type="button" data-as="set">${svg("i-image")}<span>${has ? "Ndrysho foton" : "Vendos foto"}</span></button>
      ${has ? `<button type="button" data-as="del">${svg("i-close")}<span>Hiq foton</span></button>` : ""}
      <button type="button" data-as="prof">${svg("n-profili")}<span>Profilet</span></button></div>`;
    const close = () => { el.remove(); removeEventListener("hashchange", close); };
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-as]");
      if (!b) { if (e.target === el) close(); return; }
      close();
      if (b.dataset.as === "set") pickPhoto(H, done);
      else if (b.dataset.as === "del") { try { localStorage.removeItem("fs.pf.photo." + H.pid()); } catch (x) { /* */ } H.toast("Fotoja u hoq"); done(); }
      else H.profilesOpen();
    });
    addEventListener("hashchange", close);
    document.body.append(el);
  }

  // ikonat (si te Kreu): këto dosje janë ikona, të tjerat foto
  const ICON_RX = /\/(ikonat_shqiptare|hyjlindesja|krishti|apostujt|eterit|festat)\//;
  const KIND = { psaltiri: "Psaltiri", ungjilli: "Ungjilli", apostulli: "Apostulli", eterit: "Etërit", profecite: "Profecitë", lajm: "Lajme" };
  const TABS = [
    ["video", "i-play", "Video"],
    ["ikona", "i-cross", "Ikona"],
    ["tekste", "i-quote", "Tekste"],
    ["shenime", "i-pen", "Shënime"],
    ["foto", "i-image", "Foto"],
  ];
  const TAB_KEYS = TABS.map((t) => t[0]);

  let tab = null, txtKind = "all", lb = null;

  function all(H) {
    const L = H.likes() || {};
    return Object.entries(L).filter(([, v]) => v && typeof v === "object")
      .sort((a, b) => (b[1].at || 0) - (a[1].at || 0))
      .map(([id, v]) => Object.assign({ id }, v));
  }
  const isVideo = (x) => x.kind === "video" || /^kr:yt:/.test(x.id);
  const photoOf = (x) => (x.photo && typeof x.photo === "string" ? x.photo : x.kind === "ikona" && typeof x.img === "string" ? x.img : "");
  const isIcon = (x) => x.kind === "ikona" || ICON_RX.test(photoOf(x));
  function groups(H) {
    const L = all(H);
    return {
      video: L.filter(isVideo),
      ikona: L.filter((x) => !isVideo(x) && !x.text && isIcon(x)),
      tekste: L.filter((x) => !isVideo(x) && x.text),
      shenime: (H.notes() || []).filter((n) => n && typeof n === "object"),
      foto: L.filter((x) => !isVideo(x) && !x.text && photoOf(x) && !isIcon(x)),
      total: L.length,
    };
  }

  const go = (H, link) => {
    if (!link) return;
    if (/^https?:/i.test(link)) H.openSite(link);
    else location.hash = String(link).replace(/^#?\/?/, "#/");
  };
  const heartBtn = (H, id) => {
    const on = H.isLiked(id);
    return `<button type="button" class="pf-heart${on ? " on" : ""}" data-pfh="${attr(id)}" aria-pressed="${on}" aria-label="Pëlqej">${svg(on ? "i-heart-fill" : "i-heart")}</button>`;
  };
  function flipHeart(H, b, item) {
    const on = H.toggleLike(item);
    b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on));
    const u = $("use", b); if (u) u.setAttribute("href", on ? "#i-heart-fill" : "#i-heart");
    const t = b.closest(".pf-tile"); if (t) t.classList.toggle("off", !on);
    H.haptic && H.haptic(8);
  }

  /* ---------- skedat ---------- */
  function emptyLine(H, ic, t) { return `<p class="pf-empty">${svg(ic)}<span>${H.esc(t)}</span></p>`; }

  function videoHtml(H, L) {
    if (!L.length) return emptyLine(H, "i-play", "Asnjë video e pëlqyer.");
    return `<div class="pf-grid pf-g916">${L.map((x, i) => `
      <div class="pf-tile pf-vid" data-i="${i}" role="button" tabindex="0" aria-label="${attr(x.text || "Video")}">
        ${x.img ? `<img src="${attr(x.img)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ""}
        <span class="pf-play">${svg("i-play")}</span>
        <span class="pf-cap">${H.esc(x.text || "")}</span>${heartBtn(H, x.id)}</div>`).join("")}</div>`;
  }
  function picsHtml(H, L, icons) {
    if (!L.length) return emptyLine(H, icons ? "i-cross" : "i-image", icons ? "Asnjë ikonë e pëlqyer." : "Asnjë foto e pëlqyer.");
    return `<div class="pf-grid ${icons ? "pf-g34 pf-icons" : "pf-g11"}">${L.map((x, i) => `
      <div class="pf-tile pf-pic" data-i="${i}" role="button" tabindex="0" aria-label="${attr(x.ref || "")}">
        <img src="${attr(photoOf(x))}" alt="" loading="lazy" decoding="async">${heartBtn(H, x.id)}</div>`).join("")}</div>`;
  }
  function textsHtml(H, L) {
    if (!L.length) return emptyLine(H, "i-quote", "Asnjë tekst i pëlqyer.");
    const kinds = [];
    L.forEach((x) => { const k = KIND[x.kind] ? x.kind : "tjera"; if (!kinds.includes(k)) kinds.push(k); });
    if (txtKind !== "all" && !kinds.includes(txtKind)) txtKind = "all";
    const order = Object.keys(KIND).concat("tjera").filter((k) => kinds.includes(k));
    const chips = order.length > 1 ? `<div class="pf-kinds" role="tablist">${[["all", "Të gjitha"]].concat(order.map((k) => [k, KIND[k] || "Të tjera"]))
      .map(([k, l]) => `<button type="button" class="pf-kind" data-pk="${k}" aria-pressed="${txtKind === k}">${H.esc(l)}</button>`).join("")}</div>` : "";
    const shown = txtKind === "all" ? L : L.filter((x) => (KIND[x.kind] ? x.kind : "tjera") === txtKind);
    return chips + `<div class="pf-cards">${shown.map((x) => H.card(x, KIND[x.kind] || "")).join("")}</div>`;
  }
  function notesHtml(H, L) {
    return `<button type="button" class="pf-new" id="pfNoteNew">${svg("i-pen")}<span>Shënim i ri</span></button>
      ${L.length ? `<div class="pf-notes">${L.map((n, i) => `
        <article class="pf-note" data-n="${i}" role="button" tabindex="0">
          ${n.text ? `<blockquote>“${H.esc(H.shortText(String(n.text), 180))}”</blockquote>${n.ref ? `<p class="pf-nref">${H.esc(n.ref)}</p>` : ""}` : ""}
          <p class="pf-ntext">${H.esc(n.note || "")}</p>
          <p class="pf-ndate">${n.at ? H.esc(H.fmtDate(n.at)) : ""}${n.link ? ` · <a href="${attr(n.link)}">Lexo</a>` : ""}</p>
        </article>`).join("")}</div>` : emptyLine(H, "i-pen", "Asnjë shënim.")}`;
  }

  function renderBody(H, G) {
    const body = $("#pfBody");
    if (!body) return;
    const L = G[tab] || [];
    body.dataset.tab = tab;
    body.onclick = null; body.onkeydown = null;
    body.innerHTML = tab === "video" ? videoHtml(H, L) : tab === "ikona" ? picsHtml(H, L, true) : tab === "foto" ? picsHtml(H, L, false)
      : tab === "shenime" ? notesHtml(H, L) : textsHtml(H, L);
    if (tab === "tekste") {
      const items = {}; L.forEach((x) => (items[x.id] = x));
      H.bindCards(body, items);
      $$("[data-pk]", body).forEach((b) => b.addEventListener("click", () => { txtKind = b.dataset.pk; renderBody(H, G); }));
    } else if (tab === "shenime") {
      $("#pfNoteNew", body).addEventListener("click", () => H.noteEdit(null, null));
      $$(".pf-note", body).forEach((c) => c.addEventListener("click", (e) => { if (!e.target.closest("a")) H.noteEdit(L[+c.dataset.n]); }));
    } else {
      body.onclick = (e) => {
        const t = e.target.closest(".pf-tile"); if (!t) return;
        const x = L[+t.dataset.i]; if (!x) return;
        const hb = e.target.closest("[data-pfh]");
        if (hb) { e.stopPropagation(); flipHeart(H, hb, x); return; }
        if (tab === "video") go(H, x.link);
        else openLb(H, L, +t.dataset.i, tab === "ikona");
      };
      body.onkeydown = (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("pf-tile")) { e.preventDefault(); e.target.click(); } };
    }
    H.enter(body);
  }

  function setTab(H, G, k, user) {
    if (!TAB_KEYS.includes(k)) k = "video";
    tab = k;
    try { H.store.set("pf.tab", k); } catch (e) { /* */ }
    const bar = $(".pf-tabs");
    if (bar) {
      $$("[data-pt]", bar).forEach((b) => b.setAttribute("aria-selected", String(b.dataset.pt === k)));
      const b = $(`[data-pt="${k}"]`, bar);
      if (b) { const x = b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2; bar.scrollTo ? bar.scrollTo({ left: Math.max(0, x), behavior: user ? "smooth" : "auto" }) : (bar.scrollLeft = x); }
      // po faqja ka zbritur poshtë skedave, përmbajtja e re nis nga sipër
      const pane = bar.closest(".pane"); if (user && pane && pane.scrollTop > bar.offsetTop) pane.scrollTop = bar.offsetTop;
    }
    renderBody(H, G);
  }

  /* ---------- pamja e plotë e ikonës / fotos ---------- */
  function closeLb() { if (lb) { lb.remove(); lb = null; document.removeEventListener("keydown", lbKey, true); } }
  function lbKey(e) { if (e.key === "Escape") { e.stopImmediatePropagation(); closeLb(); } }
  function openLb(H, L, i, icons) {
    closeLb();
    const x = L[i]; if (!x) return;
    lb = document.createElement("div");
    lb.className = "pf-lb" + (icons ? " icon" : "");
    lb.setAttribute("role", "dialog"); lb.setAttribute("aria-modal", "true");
    const draw = () => {
      const it = L[i];
      lb.innerHTML = `<button type="button" class="pf-lb-x" data-lb="x" aria-label="Mbyll">${svg("i-close")}</button>
        <div class="pf-lb-img"><img src="${attr(photoOf(it))}" alt="" decoding="async"></div>
        <div class="pf-lb-txt">${it.text ? `<blockquote>${H.esc(it.text)}</blockquote>` : ""}${it.ref ? `<cite>${H.esc(it.ref)}</cite>` : ""}
          <div class="pf-lb-act">${heartBtn(H, it.id)}
            ${it.link && it.text ? `<button type="button" class="pf-lb-b" data-lb="read">${svg("i-book")}<span>Lexo</span></button>` : ""}
            ${icons || isIcon(it) ? "" : `<button type="button" class="pf-lb-b" data-lb="share">${svg("i-send")}<span>Ndaj</span></button>`}</div></div>
        ${L.length > 1 ? `<button type="button" class="pf-lb-n prev" data-lb="prev" aria-label="Para">‹</button><button type="button" class="pf-lb-n next" data-lb="next" aria-label="Pas">›</button>` : ""}`;
    };
    draw();
    lb.addEventListener("click", (e) => {
      const b = e.target.closest("[data-lb], [data-pfh]");
      if (!b) { if (e.target === lb) closeLb(); return; }
      const it = L[i];
      if (b.dataset.pfh != null) return flipHeart(H, b, it);
      const a = b.dataset.lb;
      if (a === "x") closeLb();
      else if (a === "read") { closeLb(); go(H, it.link); }
      else if (a === "share") H.share(it);
      else if (a === "prev" || a === "next") { i = (i + (a === "next" ? 1 : -1) + L.length) % L.length; draw(); }
    });
    let sx = 0, sy = 0;
    lb.addEventListener("touchstart", (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
    lb.addEventListener("touchend", (e) => {
      const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (L.length > 1 && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { i = (i + (dx < 0 ? 1 : -1) + L.length) % L.length; draw(); }
      else if (dy > 110 && Math.abs(dy) > Math.abs(dx) * 1.5) closeLb();
    }, { passive: true });
    document.addEventListener("keydown", lbKey, true);
    document.body.append(lb);
  }
  addEventListener("hashchange", closeLb);

  /* ---------- faqja e Profilit ---------- */
  function view(want) {
    const H = host();
    if (!H) return;
    const [list, main] = H.panes();
    closeLb();
    const G = groups(H);
    const name = String(H.profileName() || "");
    const cn = (() => { try { return (H.candles() || []).length; } catch (e) { return 0; } })();
    if (TAB_KEYS.includes(want)) tab = want;
    else if (!tab) {
      const saved = (() => { try { return H.store.get("pf.tab", ""); } catch (e) { return ""; } })();
      tab = TAB_KEYS.includes(saved) ? saved : TAB_KEYS.find((k) => G[k].length) || "video";
    }
    const stat = (n, l, a) => `<${a.href ? `a href="${a.href}"` : `button type="button" data-pt="${a.pt}"`} class="pf-stat"><b>${n}</b><small>${l}</small></${a.href ? "a" : "button"}>`;
    list.innerHTML = `<div class="pf">
      <section class="pf-hero">
        <div class="pf-id">
          <button type="button" class="pf-ava" id="pfAva" aria-label="Fotoja e profilit">${(H.pid && ava(H.pid(), name)) || "☦"}</button>
          <button type="button" class="pf-who" id="pfWho" aria-label="Ndrysho profilin"><span>${H.esc(name)}</span><i aria-hidden="true">▾</i></button>
          <a class="pf-gear" href="#/cilesimet" aria-label="Cilësimet">${svg("i-gear")}</a>
        </div>
        <div class="pf-stats">
          ${stat(G.total, "Pëlqime", { pt: "tekste" })}
          ${stat(G.shenime.length, "Shënime", { pt: "shenime" })}
          ${stat(cn, "Qirinj", { href: "#/lutja" })}
        </div>
      </section>
      <div class="pf-list">
        ${window.FSArg ? `<a class="pf-row" href="#/arritjet"><span class="pf-row-ic">${svg("i-check")}</span><span class="pf-row-l">Arritjet e mia</span><i class="pf-row-ch" aria-hidden="true">›</i></a>` : ""}
        ${window.FSCoins ? `<a class="pf-row" href="#/monedhat"><span class="pf-row-ic">${FSCoins.coin()}</span><span class="pf-row-l">Monedhat</span>${FSCoins.chip({ tag: "span" })}</a>` : ""}
        <a class="pf-row" href="#/cilesimet/leximi"><span class="pf-row-ic">${svg("i-download")}</span><span class="pf-row-l">Ruaj / Rikthe leximin</span><i class="pf-row-ch" aria-hidden="true">›</i></a>
        ${(() => { try { return H.authorOK && H.authorOK() ? `<a class="pf-row admin" href="#/autori-admin"><span class="pf-row-ic">${svg("i-gear")}</span><span class="pf-row-l">Paneli i Adminit</span><i class="pf-row-ch" aria-hidden="true">›</i></a>` : ""; } catch (e) { return ""; } })()}
      </div>
      <nav class="pf-tabs" role="tablist" aria-label="Skedat">${TABS.map(([k, ic, l]) => `
        <button type="button" role="tab" class="pf-tab" data-pt="${k}" aria-selected="${k === tab}">${svg(ic)}<span>${H.esc(l)}</span>${G[k].length ? `<small>${G[k].length}</small>` : ""}</button>`).join("")}
      </nav>
      <div class="pf-body" id="pfBody"></div>
    </div>`;
    main.innerHTML = H.emptyMain();
    H.setMode("list");
    $("#pfWho", list).addEventListener("click", H.profilesOpen);
    $("#pfAva", list).addEventListener("click", () => (H.pid ? avaSheet(H, () => view(tab)) : H.profilesOpen()));
    $$("[data-pt]", list).forEach((b) => b.addEventListener("click", () => { H.haptic && H.haptic(6); setTab(H, G, b.dataset.pt, true); }));
    // rrëshqitja anash ndërron skedën (jo mbi çipat apo skedat, që lëvizin vetë)
    const body = $("#pfBody", list);
    let sx = 0, sy = 0, ok = false;
    body.addEventListener("touchstart", (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; ok = e.touches.length === 1 && !e.target.closest(".pf-kinds, input, textarea"); }, { passive: true });
    body.addEventListener("touchend", (e) => {
      if (!ok) return; ok = false;
      const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 2) return;
      const i = TAB_KEYS.indexOf(tab) + (dx < 0 ? 1 : -1);
      if (i >= 0 && i < TAB_KEYS.length) setTab(H, G, TAB_KEYS[i], true);
    }, { passive: true });
    H.enter(list);
    setTab(H, G, tab, false);
  }

  function refresh() {
    if (/^#\/(pelqyerat|profili|shenime)/.test(location.hash) && $(".pf")) view(tab);
  }

  /* =====================================================================
     CILËSIMET — e njëjta faqe e app.js (çdo cilësim me sjelljen e vet), e rigrupuar në lista të shkurtra
     ===================================================================== */
  const row = (ic, label, value, extra) => `${ic ? `<span class="pfs-ic">${ic}</span>` : ""}<span class="pfs-l">${label}</span>${value != null ? `<em class="pfs-v">${value}</em>` : ""}${extra || ""}`;
  const chev = `<i class="pfs-chev" aria-hidden="true">›</i>`;
  const fmtDay = (t) => { try { return new Date(t).toLocaleDateString("sq-AL"); } catch (e) { return ""; } };
  const musicNow = () => { const b = $('#musicSheet [data-lang][aria-checked="true"]'); return b ? b.textContent.trim() : ""; };
  // vlera e Muzikës rifreskohet kur ndërrohet gjuha te fleta e saj
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("#musicSheet [data-lang]")) setTimeout(() => { const v = $("#pfsMusic .pfs-v"); if (v) v.textContent = musicNow(); }, 0); });

  function backupControls(H, box) {
    if (window.FSLlogaria) FSLlogaria.controls(H, box);   // e njëjta gjendje në çdo telefon (kur shërbimi është ndezur)
    const last = H.store.get("author.lastBackup", 0);
    const save = document.createElement("button");
    save.type = "button";
    save.className = "pfs-row";
    save.innerHTML = row(svg("i-download"), "Ruaj kopjen", last ? fmtDay(last) : null);
    box.append(save);
    save.addEventListener("click", () => {
      H.haptic && H.haptic([15, 30, 15]);
      H.saveBackup();
      setTimeout(() => {
        const t = H.store.get("author.lastBackup", 0);
        let v = $(".pfs-v", save);
        if (t) {
          if (!v) { v = document.createElement("em"); v.className = "pfs-v"; save.append(v); }
          v.textContent = fmtDay(t);
        }
      }, 300);
    });
    const restore = document.createElement("button");
    restore.type = "button";
    restore.className = "pfs-row";
    restore.innerHTML = row(svg("i-refresh"), "Rikthe nga kopja");
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.hidden = true;
    box.append(restore, input);
    restore.addEventListener("click", () => input.click());
    input.addEventListener("change", async () => {
      const f = input.files && input.files[0];
      input.value = "";
      if (!f) return;
      try {
        const j = JSON.parse(await f.text());
        if (!j || j.app !== "Fjala e Shenjtë" || !j.data || typeof j.data !== "object" || Array.isArray(j.data)) throw new Error("skedar i panjohur");
        const entries = Object.entries(j.data).filter(([k]) => k.startsWith("fs."));
        if (entries.some(([, v]) => typeof v !== "string")) throw new Error("kopje e pavlefshme");
        if (!confirm(`Të rikthehen të dhënat nga kopja e ${new Date(j.at).toLocaleString("sq-AL")}? Vlerat e tanishme për të dhënat që gjenden në kopje zëvendësohen.`)) return;
        const before = entries.map(([k]) => [k, localStorage.getItem(k)]);
        // Në rast se hapësira nuk mjafton, mos lër një restaurim të pjesshëm.
        let applied = 0;
        try {
          for (const [k, v] of entries) { localStorage.setItem(k, v); applied++; }
        } catch (err) {
          for (const [k] of before.slice(0, applied)) localStorage.removeItem(k);
          for (const [k, v] of before.slice(0, applied)) if (v !== null) localStorage.setItem(k, v);
          throw err;
        }
        H.toast("U rikthye ✓");
        setTimeout(() => location.reload(), 600);
      } catch (err) { H.toast("Kopja nuk u rikthye"); }
    });
  }

  function settings(target) {
    const H = host();
    if (!H) return;
    const [list, main] = H.panes();
    if (target === "leximi") {
      list.innerHTML = `<header class="page-head pfs-head"><a class="back-btn" href="#/profili" aria-label="Kthehu">${svg("i-back")}</a><h1>Ruaj / Rikthe leximin</h1></header>
        <div class="pfs"><section class="pfs-g"><p class="pfs-h">Kopja e plotë përfshin shenjuesit, vendet ku e le leximin dhe të dhënat e tjera të ruajtura në aplikacion. Skedari mbetet te ti; aplikacioni nuk e ngarkon në internet.</p><div class="pfs-list"></div></section></div>`;
      backupControls(H, $(".pfs-list", list));
      main.innerHTML = H.emptyMain();
      H.setMode("list");
      H.enter(list);
      return;
    }
    H.legacySettings();                       // faqja e vjetër: krijon dhe lidh çdo cilësim
    const q = (s) => $(s, list);
    const used = new Set();
    const useSec = (el) => { const s = el && el.closest(".set-sec"); if (s) used.add(s); return el; };
    const thFold = useSec(q(".th-fold"));
    const fxSec = q(".fx-set"); if (fxSec) used.add(fxSec);
    const fxRows = fxSec ? $$(".fx-row", fxSec) : [];
    const auTap = useSec(q("#setAuTap"));
    const meForm = useSec(q("#setMe"));
    useSec(q('a.set-link[href="#/emri"]'));
    useSec(q('a.set-link[href="#/njoftimet"]'));
    const ver = q(".set-ver");
    const rest = $$(".set-sec", list).filter((s) => !used.has(s));   // çdo seksion tjetër (i shtuar më vonë) mbetet i plotë

    const wrap = document.createElement("div");
    wrap.className = "pfs";
    const sec = (title) => {
      const s = document.createElement("section"); s.className = "pfs-g";
      s.innerHTML = `<h2 class="pfs-h">${H.esc(title)}</h2><div class="pfs-list"></div>`;
      wrap.append(s); return $(".pfs-list", s);
    };
    const add = (box, tag, cls, html, attrs) => {
      const el = document.createElement(tag); el.className = "pfs-row" + (cls ? " " + cls : "");
      if (attrs) Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
      el.innerHTML = html; box.append(el); return el;
    };

    // Profili: emrat (formulari i vjetër, i palosur) dhe njerëzit e mi
    {
      const box = sec("Profili");
      if (meForm) {
        const d = document.createElement("details"); d.className = "pfs-fold";
        const nm = () => [H.store.get("me.name", ""), H.store.get("me.bapt", "")].filter(Boolean).map((x) => H.esc(x)).join(" · ");
        d.innerHTML = `<summary class="pfs-row">${row(svg("i-pen"), "Emri", nm(), chev)}</summary>`;
        const inner = document.createElement("div"); inner.className = "pfs-fold-in"; inner.append(meForm); d.append(inner);
        meForm.addEventListener("submit", () => setTimeout(() => { const v = $(".pfs-v", d); if (v) v.innerHTML = nm(); }, 0));
        box.append(d);
      }
      add(box, "a", "", row(svg("i-calendar"), "Njerëzit e mi", null, chev), { href: "#/emri" });
    }
    // Pamja: ngjyrat dhe atmosfera
    {
      const box = sec("Pamja");
      if (thFold) { thFold.classList.add("pfs-fold"); box.append(thFold); }
      if (fxRows.length) {
        const fx = document.createElement("div"); fx.className = "fx-set pfs-fx";
        fxRows.forEach((r) => { $$("small", r).forEach((s) => s.remove()); r.classList.add("pfs-row"); fx.append(r); });
        box.append(fx);
      }
    }
    // Leximi: madhësia e shkrimit (e njëjta si butonat A−/A+ të lexuesit)
    {
      const box = sec("Leximi");
      const r = add(box, "div", "pfs-size", row(svg("i-book"), "Madhësia e shkrimit", null,
        `<span class="pfs-step"><button type="button" data-fs="-1" aria-label="Më i vogël">A−</button><b>${H.readSize()}</b><button type="button" data-fs="1" aria-label="Më i madh">A+</button></span>`));
      $$("[data-fs]", r).forEach((b) => b.addEventListener("click", () => { $("b", r).textContent = H.readSize(+b.dataset.fs); H.haptic && H.haptic(6); }));
    }
    // Njoftimet
    {
      const box = sec("Njoftimet");
      const [on, n] = (() => { try { return H.notifCount(); } catch (e) { return [0, 0]; } })();
      add(box, "a", "", row(svg("i-bell"), "Njoftimet", n ? `${on}/${n}` : null, chev), { href: "#/njoftimet" });
    }
    // Muzika
    if (window.Music && Music.openSheet) {
      const box = sec("Muzika");
      const b = add(box, "button", "", row(svg("i-music"), "Muzika bizantine", H.esc(musicNow()), chev), { type: "button", id: "pfsMusic" });
      b.addEventListener("click", () => Music.openSheet());
    }
    // E njëjta kopje lokale si te hyrja «Ruaj / Rikthe leximin» te Profili.
    backupControls(H, sec("Të dhënat"));
    if (window.FSStatistika) {
      const box = sec("Privatësia");
      const b = add(box, "button", "", row(svg("i-gear"), "Statistikat anonime", FSStatistika.enabled() ? "Aktive" : "Joaktive", chev), {type:"button","aria-pressed":String(FSStatistika.enabled())});
      const p = document.createElement("p");
      p.textContent = "Numërohen vetëm hapjet e seksioneve publike, pa profil, emër, tekst, cookies ose identifikues. Mund t’i çaktivizosh këtu.";
      p.style.cssText="padding:0 16px 12px;font-size:.86em;line-height:1.4";
      box.append(p);
      b.addEventListener("click", () => {
        const on = FSStatistika.setEnabled(!FSStatistika.enabled());
        b.setAttribute("aria-pressed", String(on));
        b.innerHTML = row(svg("i-gear"), "Statistikat anonime", on ? "Aktive" : "Joaktive", chev);
      });
    }
    // Autori (vetëm kur është ndezur mënyra e autorit)
    if (auTap) {
      const box = sec("Autori");
      auTap.className = "pfs-row";
      auTap.innerHTML = row(svg("i-pen"), "Redaktimi", null, chev);
      box.append(auTap);
    }
    // Rreth app-it: versioni (5 prekje → autori, si më parë) dhe licencat e imazheve
    {
      const box = sec("Rreth aplikacionit");
      add(box, "a", "", row(svg("i-image"), "Imazhet", null, chev), { href: "#/imazhet" });
      if (ver) {
        const v = H.version ? H.version() : "";
        ver.className = "pfs-row pfs-ver";
        ver.innerHTML = row(`<img class="pfs-emb" src="img/emblema-160.webp" alt="" width="160" height="160">`, "Fjala e Shenjtë", v ? "v" + H.esc(v) : null);
        box.append(ver);
      }
    }
    rest.forEach((s) => wrap.append(s));

    const head = document.createElement("header");
    head.className = "page-head pfs-head";
    head.innerHTML = `<a class="back-btn" href="#/pelqyerat" aria-label="Kthehu">${svg("i-back")}</a><h1>Cilësimet</h1>`;
    list.replaceChildren(head, wrap);
    H.enter(list);
  }

  window.FSProfili = Object.freeze({ view, refresh, settings, closeLightbox: closeLb, ava, photo });
})();
