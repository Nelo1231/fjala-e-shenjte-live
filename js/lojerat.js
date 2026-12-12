/* Lojërat e reja të «Argëtohu dhe Mëso» — 15 lojëra, përmbajtje vetëm nga tekstet e aplikacionit.
   API:  window.FSGames = { list, has(key), open(key, host, ctx), cards(store), fx }
   ctx = { listPane, icon, esc, haptic, toast, store, load, back, onFinish?, sfx?, bible?, feasts?, icons? }
   Ruajtja: store "quiz3" = { [key]: { best, games, stars } }   (nuk prek "quiz2" dhe "quiz.prof") */
(function () {
  "use strict";

  const LIST = [
    { key: "kush", title: "Kush e tha?", emoji: "💬", desc: "Fjala e shenjtë: gjej atin që e tha", how: ["Lexo fjalën e etërve.", "Zgjidh kush e ka thënë.", "10 fjalë, 3 zemra. Radhazi = më shumë pikë."] },
    { key: "kandilet", title: "Kandilet", emoji: "🕯️", desc: "Gjej fjalën e Psalmit para se të shuhen kandilët", how: ["Një fjalë e vargut është fshehur.", "Prek shkronjat. Çdo gabim shuan një kandil.", "6 vargje. Ke 6 kandila në çdo varg."] },
    { key: "ciftet", title: "Çiftet e Shenjta", emoji: "🎴", desc: "Bashko fillimin e vargut me fundin e tij", how: ["Kujto vendet kur kartat shfaqen.", "Gjej çiftet: fillimi dhe fundi i vargut.", "5 nivele, nga 3 deri në 8 çifte."] },
    { key: "vija", title: "Vija e Vitit", emoji: "🗓️", desc: "Rendit kujtimet e shenjtorëve sipas kalendarit", how: ["Prek kujtimin që bie më herët në vit.", "Radhazi deri te më i vonshmi.", "6 vija, 3 zemra."] },
    { key: "kerko", title: "Fjalëkërkimi", emoji: "🔍", desc: "Gjej në rrjetë fjalët e një vargu të Psalmit", how: ["Tërhiq gishtin mbi shkronjat.", "Fjalët shkojnë djathtas, poshtë ose në diagonale.", "4 rrjeta, kohë e kufizuar."] },
    { key: "fjalet", title: "Plotëso Ungjillin", emoji: "✒️", desc: "Vendos fjalët që mungojnë në vargun e Ungjillit", how: ["Prek fjalët me radhë dhe plotëso vargun para se të mbarojë koha."] },
    { key: "librat", title: "Rafti i Librave", emoji: "📚", desc: "Vendos librat e Shkrimit në radhën e tyre", how: ["Prek vendin ku shkon libri në raft; tri gabime e mbyllin lojën."] },
    { key: "shkruaj", title: "Shkruaj Psalmin", emoji: "⌨️", desc: "Shkruaj vargun e Psalmit sa më shpejt", how: ["Shkruaj shkronjat e vargut; hapësirat dhe shenjat kalohen vetë."] },
    { key: "ungjilli", title: "Ungjilli i Ditës", emoji: "🔤", desc: "Rindërto fjalët e Ungjillit të ditës", how: ["Prek shkronjat me radhë dhe ndërto fjalën e Ungjillit."] },
    { key: "kujtimi", title: "Kujtimet e Shenjtorëve", emoji: "🔗", desc: "Bashko shenjtorin me ditën e kujtimit", how: ["Prek shenjtorin, pastaj ditën e kujtimit të tij."] },
    { key: "shenjtori", title: "Kush është shenjtori?", emoji: "☦️", desc: "Gjeje nga jeta e tij në Sinaksar", how: ["Lexo shenjat nga Sinaksari; me më pak shenja merr më shumë pikë."] },
    { key: "ikonat", title: "Kujtesa e Ikonave", emoji: "🖼️", desc: "Gjej çiftet e ikonave të njëjta", how: ["Kthe dy karta njëherësh dhe gjej çiftet me sa më pak lëvizje."] },
    { key: "festat", title: "Radha e të Kremteve", emoji: "🔔", desc: "Rendit të kremtet që vijnë sipas datës", how: ["Tërhiq kartat ose prek dy prej tyre për t'i ndërruar, pastaj «Kontrollo»."] },
    { key: "vertete", title: "E vërtetë apo jo?", emoji: "⚖️", desc: "Datat e vitit kishtar në 60 sekonda", how: ["Rrëshqit djathtas për «Po», majtas për «Jo»; gabimi merr 5 sekonda."] },
    { key: "huaja", title: "Cila nuk përket?", emoji: "🧭", desc: "Gjej të kremten që s'është nga grupi", how: ["Tri të kremte janë të një grupi; prek të katërtën para se të mbarojë koha."] },
  ];
  const BY = Object.fromEntries(LIST.map((g) => [g.key, g]));
  const MUAJT = ["Janar", "Shkurt", "Mars", "Prill", "Maj", "Qershor", "Korrik", "Gusht", "Shtator", "Tetor", "Nëntor", "Dhjetor"];
  const STOP = new Set("edhe dhe është janë sepse ashtu atëherë kështu prandaj mbi nga për tek në që por ose nuk mos asnjë gjithë cilët cili cila atij asaj tyre tona tuaj tënde tënd tim time sime".split(" "));
  const REDUCED = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } };
  const rnd = (n) => Math.floor(Math.random() * n);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[rnd(a.length)];
  const stars = (n) => "★".repeat(n) + "☆".repeat(3 - n);
  const pad2 = (n) => String(n).padStart(2, "0");

  /* ---------- efektet (të përbashkëta, edhe për lojërat e vjetra) ---------- */
  const fx = {
    burst(x, y, n) {
      if (REDUCED()) return;
      const box = document.createElement("div");
      box.className = "lx-burst";
      box.style.left = (x == null ? innerWidth / 2 : x) + "px";
      box.style.top = (y == null ? innerHeight / 2 : y) + "px";
      n = n || 18;
      for (let i = 0; i < n; i++) {
        const s = document.createElement("i");
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, r = 40 + Math.random() * 80;
        s.style.setProperty("--dx", Math.cos(a) * r + "px");
        s.style.setProperty("--dy", Math.sin(a) * r + "px");
        s.style.animationDelay = Math.random() * 0.08 + "s";
        box.appendChild(s);
      }
      document.body.appendChild(box);
      setTimeout(() => box.remove(), 1100);
    },
    // «+25» që pluskon mbi një element
    float(el, text, cls) {
      if (!el || !el.getBoundingClientRect) return;
      const r = el.getBoundingClientRect();
      const t = document.createElement("div");
      t.className = "lx-float " + (cls || "");
      t.textContent = text;
      t.style.left = r.left + r.width / 2 + "px";
      t.style.top = r.top + "px";
      document.body.appendChild(t);
      setTimeout(() => t.remove(), 1100);
    },
    // vezullim i skajeve të ekranit: ok / bad
    flash(kind) {
      if (REDUCED()) return;
      const f = document.createElement("div");
      f.className = "lx-flash " + (kind || "ok");
      document.body.appendChild(f);
      setTimeout(() => f.remove(), 520);
    },
  };

  /* ---------- ruajtja ---------- */
  const DBK = "quiz3";
  const getRec = (ctx, key) => Object.assign({ best: 0, games: 0, stars: 0 }, (ctx.store.get(DBK, {}) || {})[key]);

  /* ---------- lëvizja e përbashkët e lojës ---------- */
  function open(key, host, ctx) {
    const def = BY[key];
    if (!def || !host) return false;
    const tok = {};
    host.__lx = tok;
    const timers = [], offs = [];
    const X = {
      key, def, host, ctx,
      esc: ctx.esc || ((s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))),
      alive: () => host.__lx === tok && /^#\/kuiz/.test(location.hash),
      later(fn, ms) { const t = setTimeout(() => { if (X.alive()) fn(); }, ms); timers.push(t); return t; },
      every(fn, ms) { const t = setInterval(() => { if (!X.alive()) { clearInterval(t); return; } fn(); }, ms); timers.push(t); return t; },
      stop() { timers.splice(0).forEach((t) => { clearTimeout(t); clearInterval(t); }); offs.splice(0).forEach((f) => f()); },
      // dëgjues mbi document/window që hiqet vetë kur ndërron ekrani ose faqja
      on(t, ev, fn, o) { const h = (e) => { if (!X.alive()) { t.removeEventListener(ev, h, o); return; } fn(e); }; t.addEventListener(ev, h, o); offs.push(() => t.removeEventListener(ev, h, o)); },
      rec: getRec(ctx, key),
      render(inner, cls) {
        X.stop();
        host.innerHTML = `<header class="page-head"><a class="back-btn" href="${ctx.back || "#/kuiz"}" aria-label="Kthehu">${ctx.icon("back")}</a><h1>${X.esc(def.title)}</h1></header><div class="lx lx-${key} ${cls || ""}">${inner}</div>`;
        host.classList.remove("enter"); void host.offsetWidth; host.classList.add("enter");
        return host.querySelector(".lx");
      },
      q: (s, el) => (el || host).querySelector(s),
      qa: (s, el) => [...(el || host).querySelectorAll(s)],
      hud(o) {
        return `<div class="lx-hud"><span class="lx-pill">${o.left || ""}</span><span class="lx-pill mid">${o.mid || ""}</span><span class="lx-pill pts"><b id="lxScore">${o.score || 0}</b>${o.combo > 1 ? `<small>×${o.combo}</small>` : ""}</span></div>`;
      },
      setScore(v, combo) {
        const b = X.q("#lxScore"); if (!b) return;
        b.textContent = v; b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump");
        const p = b.parentNode; let s = p.querySelector("small");
        if (combo > 1) { if (!s) { s = document.createElement("small"); p.appendChild(s); } s.textContent = "×" + combo; s.classList.remove("hot"); void s.offsetWidth; s.classList.add("hot"); }
        else if (s) s.remove();
      },
      timeBar(secs, onEnd) {
        const bar = X.q("#lxBar"); if (!bar) return null;
        const t0 = Date.now(); let ended = false;
        bar.style.transition = "none"; bar.style.width = "100%"; void bar.offsetWidth;
        bar.style.transition = `width ${secs}s linear`; bar.style.width = "0%";
        const h = X.every(() => {
          if (ended) return;
          const left = secs - (Date.now() - t0) / 1000;
          bar.classList.toggle("hurry", left < 5);
          if (left <= 0) { ended = true; clearInterval(h); onEnd(); }
        }, 200);
        return { stop() { ended = true; clearInterval(h); const w = bar.getBoundingClientRect().width / bar.parentNode.getBoundingClientRect().width; bar.style.transition = "none"; bar.style.width = w * 100 + "%"; }, left: () => secs - (Date.now() - t0) / 1000 };
      },
      // ekrani i hyrjes
      intro(go) {
        const r = getRec(ctx, key); X.rec = r;
        const root = X.render(`<section class="lx-intro">
          <div class="lx-intro-e"><span>${def.emoji}</span></div>
          <h2>${X.esc(def.title)}</h2><p class="lx-intro-d">${X.esc(def.desc)}</p>
          <ol class="lx-how">${def.how.map((h) => `<li>${X.esc(h)}</li>`).join("")}</ol>
          <p class="lx-intro-b">${r.best ? `🏆 Rekordi: <b>${r.best}</b> · <span class="lx-st">${stars(r.stars)}</span>` : "Ende pa rekord. Bëhu i pari!"}</p>
          <button class="btn primary lx-go" id="lxGo">Fillo lojën</button></section>`, "is-intro");
        X.q("#lxGo", root).addEventListener("click", () => { ctx.haptic(18); go(); });
      },
      // ekrani i fundit
      finish(o) {
        // o = { score, st(0..3), lines:[html], extra:html }
        const all = ctx.store.get(DBK, {}) || {};
        const g = Object.assign({ best: 0, games: 0, stars: 0 }, all[key]);
        const recd = o.score > g.best;
        g.games++; if (recd) g.best = o.score; g.stars = Math.max(g.stars, o.st);
        all[key] = g; ctx.store.set(DBK, all);
        try { ctx.onFinish && ctx.onFinish({ key, score: o.score, stars: o.st, record: recd, played: Object.keys(all).filter((k) => BY[k] && all[k].games > 0) }); } catch (e) { /* */ }
        const root = X.render(`<section class="lx-over">
          <p class="lx-over-t">${o.title || "Loja mbaroi"}</p>
          <div class="lx-over-st" aria-label="${o.st} nga 3 yje">${[0, 1, 2].map((i) => `<i class="${i < o.st ? "on" : ""}" style="--i:${i}">★</i>`).join("")}</div>
          <b class="lx-final">${o.score}</b>
          <p class="lx-over-r">${recd ? "🏆 Rekord i ri!" : `Rekordi: ${g.best}`}</p>
          ${(o.lines || []).map((l) => `<p class="lx-over-l">${l}</p>`).join("")}
          ${o.extra || ""}
          <div class="lx-over-b"><a class="btn" href="${ctx.back || "#/kuiz"}">Lojërat</a><button class="btn primary grow" id="lxAgain">${ctx.icon("refresh")}<span>Luaj përsëri</span></button></div>
        </section>`, "is-over");
        X.q("#lxAgain", root).addEventListener("click", () => { ctx.haptic(14); GAMES[key](X); });
        if (recd || o.st >= 2) { ctx.haptic([30, 50, 30, 50, 120], true); fx.burst(innerWidth / 2, innerHeight * 0.32, 26); try { ctx.sfx && ctx.sfx.bells(recd ? 6 : 4, 0.55); } catch (e) { /* */ } }
        return g;
      },
    };
    GAMES[key](X);
    return true;
  }

  /* =====================================================================
     1. KUSH E THA? — fjalë të etërve → autori
     ===================================================================== */
  let EPOOL = null;
  async function eterPool(ctx) {
    if (EPOOL) return EPOOL;
    const E = await ctx.load("eterit");
    const norm = (a) => a.replace(/^(Shën|Ava|Abba|Shën )\s+/i, "").trim().toLowerCase();
    const groups = {};
    ((E && E.quotes) || []).forEach((q) => {
      if (!q.a || /^Etërit e Shkretëtirës/i.test(q.a)) return;
      if (q.t.length < 45 || q.t.length > 250) return;
      const k = norm(q.a);
      (groups[k] = groups[k] || { names: {}, qs: [] });
      groups[k].names[q.a] = (groups[k].names[q.a] || 0) + 1;
      groups[k].qs.push(q);
    });
    const authors = Object.values(groups).filter((g) => g.qs.length >= 5).map((g) => ({ name: Object.entries(g.names).sort((a, b) => b[1] - a[1])[0][0], qs: g.qs }));
    EPOOL = { authors, all: authors.flatMap((a, i) => a.qs.map((q) => ({ q, i }))) };
    return EPOOL;
  }

  async function gKush(X) {
    const { ctx, esc } = X;
    const P = await eterPool(ctx);
    if (!X.alive()) return;
    if (!P.authors.length) { X.render(`<p class="lx-empty">Teksti nuk u ngarkua.</p>`); return; }
    X.intro(play);
    function play() {
      const S = { n: 0, total: 10, ok: 0, lives: 3, combo: 0, score: 0, used: new Set(), maxCombo: 0 };
      const next = () => {
        if (S.n >= S.total || S.lives <= 0) return end();
        const lvl = 1 + Math.floor(S.ok / 3), nOpt = lvl < 2 ? 3 : lvl < 4 ? 4 : 5, secs = Math.max(9, 20 - lvl * 1.5);
        let it; for (let t = 0; t < 50; t++) { it = pick(P.all); if (!S.used.has(it.q.t)) break; } S.used.add(it.q.t);
        const right = P.authors[it.i].name, set = new Set([it.i]);
        while (set.size < nOpt) set.add(rnd(P.authors.length));
        const opts = shuffle([...set]).map((i) => P.authors[i].name);
        const root = X.render(`${X.hud({ left: `<span class="lx-lives">${"❤".repeat(S.lives)}<i>${"❤".repeat(3 - S.lives)}</i></span>`, mid: `${S.n + 1}/${S.total} · Niv. ${lvl}`, score: S.score, combo: S.combo })}
          <div class="lx-time"><i id="lxBar"></i></div>
          <section class="lx-q"><p class="lx-quote">${esc(it.q.t)}</p><p class="lx-ask">Kush e tha?</p></section>
          <div class="lx-opts">${opts.map((o, i) => `<button class="lx-opt" style="--i:${i}" data-o="${esc(o)}">${esc(o)}</button>`).join("")}</div>
          <div class="lx-after" id="lxAfter"></div>`);
        let done = false, tm = null;
        const after = (ok, msg) => {
          if (done) return; done = true; tm && tm.stop();
          X.qa(".lx-opt", root).forEach((b) => { b.disabled = true; if (b.dataset.o === right) b.classList.add("right"); });
          S.n++;
          const card = X.q(".lx-q", root);
          if (ok) {
            const left = tm ? Math.max(0, tm.left()) : 0;
            S.combo++; S.ok++; S.maxCombo = Math.max(S.maxCombo, S.combo);
            const pts = Math.round(10 * lvl * (1 + (S.combo - 1) * 0.25) + left * 2);
            S.score += pts; X.setScore(S.score, S.combo);
            ctx.haptic([20, 40, 40], true); fx.flash("ok");
            const b = X.q(".lx-opt.right", root); if (b) { const r = b.getBoundingClientRect(); fx.burst(r.left + r.width / 2, r.top + r.height / 2); fx.float(b, "+" + pts); }
            card.classList.add("won");
          } else {
            S.combo = 0; S.lives--; X.setScore(S.score, 0);
            ctx.haptic([50, 40, 90], true); fx.flash("bad"); card.classList.add("shake");
            X.q(".lx-lives", root).innerHTML = `${"❤".repeat(S.lives)}<i>${"❤".repeat(3 - S.lives)}</i>`;
          }
          const src = it.q.c && it.q.c !== right ? `<small>${esc(it.q.c)}</small>` : "";
          X.q("#lxAfter", root).innerHTML = `<p class="lx-who ${ok ? "ok" : "no"}">${msg ? esc(msg) + " · " : ""}<b>${esc(right)}</b>${src}</p><button class="btn primary" id="lxNext">${S.n >= S.total || S.lives <= 0 ? "Përfundo" : "Tjetra ›"}</button>`;
          X.q("#lxNext", root).addEventListener("click", () => { ctx.haptic(10); next(); });
        };
        tm = X.timeBar(secs, () => after(false, "Koha mbaroi"));
        X.qa(".lx-opt", root).forEach((b) => b.addEventListener("click", () => {
          if (done) return;
          if (b.dataset.o === right) after(true); else { b.classList.add("wrong"); after(false); }
        }));
      };
      const end = () => {
        const st = S.ok >= 9 ? 3 : S.ok >= 6 ? 2 : S.ok >= 3 ? 1 : 0;
        X.finish({ score: S.score, st, lines: [`${S.ok} nga ${S.total} të sakta · kombinimi më i gjatë ${S.maxCombo}`] });
      };
      next();
    }
  }

  /* =====================================================================
     2. KANDILET — fjala e fshehur e vargut
     ===================================================================== */
  const KEYS = "abcçdeëfghijklmnopqrstuvxyz".split("");
  let PS = null;
  async function psalms(ctx) { if (!PS) PS = await ctx.load("psaltiri"); return PS; }

  async function gKandilet(X) {
    const { ctx, esc } = X;
    const ps = await psalms(ctx);
    if (!X.alive()) return;
    if (!ps || !ps.psalms) { X.render(`<p class="lx-empty">Teksti nuk u ngarkua.</p>`); return; }
    X.intro(play);
    function verseFor(nWords, minLen) {
      for (let t = 0; t < 400; t++) {
        const p = ps.psalms[rnd(ps.psalms.length)], vi = rnd(p.v.length), v = p.v[vi];
        if (v.length < 45 || v.length > 170) continue;
        const toks = [...v.matchAll(/[\p{L}’']+/gu)].filter((m) => new RegExp("^[a-zçë]{" + minLen + ",10}$").test(m[0]) && !STOP.has(m[0]));
        const uniq = []; toks.forEach((m) => { if (!uniq.some((u) => u[0] === m[0])) uniq.push(m); });
        if (uniq.length < nWords) continue;
        return { p, vi, v, hide: shuffle(uniq).slice(0, nWords).sort((a, b) => a.index - b.index) };
      }
      return null;
    }
    function play() {
      const S = { r: 0, total: 6, solved: 0, score: 0, hint: 1 };
      const round = () => {
        if (S.r >= S.total) return end();
        const nW = S.r < 2 ? 1 : S.r < 4 ? 2 : 3;
        const vv = verseFor(nW, S.r < 2 ? 5 : 6) || verseFor(1, 5);
        const hide = vv.hide, idx = new Set(hide.map((m) => m.index));
        let html = "", pos = 0;
        hide.forEach((m, wi) => { html += esc(vv.v.slice(pos, m.index)) + `<span class="lx-hw" data-w="${wi}">${[...m[0]].map((ch, ci) => `<i class="lx-sl" data-ch="${ch}"></i>`).join("")}</span>`; pos = m.index + m[0].length; });
        html += esc(vv.v.slice(pos));
        const guessed = new Set(), letters = new Set(hide.flatMap((m) => [...m[0]]));
        let candles = 6, over = false;
        const candleH = () => `<div class="lx-candles" aria-label="Kandila: ${candles}">${[0, 1, 2, 3, 4, 5].map((i) => `<span class="lx-cndl${i < candles ? " on" : ""}" style="--i:${i}"><s></s><b></b></span>`).join("")}</div>`;
        const root = X.render(`${X.hud({ left: `Vargu ${S.r + 1}/${S.total}`, mid: `${nW} fjalë të fshehura`, score: S.score })}
          ${candleH()}
          <section class="lx-q"><p class="eyebrow">${esc(`Psalmi ${vv.p.n}`)}</p><p class="lx-quote lx-verse">${html}</p></section>
          <div class="lx-keys">${KEYS.map((k) => `<button class="lx-key" data-k="${k}">${k.toUpperCase()}</button>`).join("")}</div>
          <div class="lx-tools"><button class="lx-tool" id="lxHint"${S.hint ? "" : " disabled"}>💡 Zbulo një shkronjë <small>−1 kandil</small></button></div>
          <div class="lx-after" id="lxAfter"></div>`);
        const slotsOf = (ch) => X.qa(`.lx-sl[data-ch="${ch}"]`, root);
        const guess = (ch) => {
          if (over || guessed.has(ch)) return;
          guessed.add(ch);
          const key = X.q(`.lx-key[data-k="${ch}"]`, root); if (key) key.disabled = true;
          if (letters.has(ch)) {
            key && key.classList.add("hit");
            slotsOf(ch).forEach((s, i) => { s.textContent = ch.toUpperCase(); s.classList.add("on"); s.style.animationDelay = i * 70 + "ms"; });
            ctx.haptic(14);
            const first = slotsOf(ch)[0]; if (first) { const r = first.getBoundingClientRect(); fx.burst(r.left + r.width / 2, r.top, 8); }
            if (X.qa(".lx-sl:not(.on)", root).length === 0) finish(true);
          } else {
            key && key.classList.add("miss");
            candles--; const c = X.qa(".lx-cndl.on", root).pop(); c && c.classList.replace("on", "out");
            ctx.haptic([40, 30, 70], true); fx.flash("bad");
            const q = X.q(".lx-q", root); q.classList.remove("shake"); void q.offsetWidth; q.classList.add("shake");
            if (candles <= 0) finish(false);
          }
        };
        const finish = (win) => {
          over = true; X.qa(".lx-key", root).forEach((k) => (k.disabled = true));
          const hb = X.q("#lxHint", root); hb && (hb.disabled = true);
          let pts = 0;
          if (win) { S.solved++; pts = 30 + candles * 12 + S.r * 10; S.score += pts; X.setScore(S.score); ctx.haptic([20, 40, 40], true); fx.flash("ok"); fx.burst(innerWidth / 2, innerHeight * 0.4, 22); X.qa(".lx-cndl.on", root).forEach((c) => c.classList.add("glow")); }
          else X.qa(".lx-sl:not(.on)", root).forEach((s) => { s.textContent = s.dataset.ch.toUpperCase(); s.classList.add("on", "no"); });
          S.r++;
          X.q("#lxAfter", root).innerHTML = `<p class="lx-who ${win ? "ok" : "no"}">${win ? `+${pts}` : "Kandilët u shuan"} · <b>${esc(`Psalmi ${vv.p.n}:${vv.vi + 1}`)}</b></p><a class="btn" href="#/psaltiri/${vv.p.n}">${ctx.icon("book")}<span>Psalmi</span></a><button class="btn primary" id="lxNext">${S.r >= S.total ? "Përfundo" : "Tjetri ›"}</button>`;
          X.q("#lxNext", root).addEventListener("click", () => { ctx.haptic(10); round(); });
        };
        X.qa(".lx-key", root).forEach((k) => k.addEventListener("click", () => guess(k.dataset.k)));
        const hb = X.q("#lxHint", root);
        hb && hb.addEventListener("click", () => {
          if (!S.hint || over || candles < 2) { ctx.toast && ctx.toast("Nuk mjaftojnë kandilët"); return; }
          const left = [...letters].filter((c) => !guessed.has(c)); if (!left.length) return;
          S.hint = 0; hb.disabled = true; candles--; const c = X.qa(".lx-cndl.on", root).pop(); c && c.classList.replace("on", "out");
          guessed.add(left[0]); const k = X.q(`.lx-key[data-k="${left[0]}"]`, root); k && (k.disabled = true, k.classList.add("hit"));
          slotsOf(left[0]).forEach((s) => { s.textContent = left[0].toUpperCase(); s.classList.add("on"); });
          ctx.haptic(10);
          if (X.qa(".lx-sl:not(.on)", root).length === 0) finish(true);
        });
        // tastiera fizike
        const onKey = (e) => {
          if (!X.alive()) { document.removeEventListener("keydown", onKey); return; }
          if (e.ctrlKey || e.metaKey || e.altKey) return;
          const ch = e.key.toLowerCase(); if (KEYS.includes(ch)) guess(ch);
        };
        document.addEventListener("keydown", onKey);
        X.later(() => {}, 0);
        root.__off = () => document.removeEventListener("keydown", onKey);
      };
      const end = () => {
        const st = S.solved >= 5 ? 3 : S.solved >= 3 ? 2 : S.solved >= 1 ? 1 : 0;
        X.finish({ score: S.score, st, lines: [`${S.solved} nga ${S.total} vargje u gjetën`] });
      };
      round();
    }
  }

  /* =====================================================================
     3. ÇIFTET E SHENJTA — kujtesë: fillimi ↔ fundi i vargut
     ===================================================================== */
  async function gCiftet(X) {
    const { ctx, esc } = X;
    const ps = await psalms(ctx);
    if (!X.alive()) return;
    if (!ps || !ps.psalms) { X.render(`<p class="lx-empty">Teksti nuk u ngarkua.</p>`); return; }
    X.intro(play);
    const LEVELS = [3, 4, 5, 6, 8];
    function pairs(n) {
      const out = [], seen = new Set();
      for (let t = 0; t < 600 && out.length < n; t++) {
        const p = ps.psalms[rnd(ps.psalms.length)], vi = rnd(p.v.length), v = p.v[vi], ws = v.split(/\s+/);
        if (v.length < 50 || v.length > 105 || ws.length < 6 || seen.has(v)) continue;
        seen.add(v);
        const h = Math.round(ws.length / 2);
        out.push({ a: ws.slice(0, h).join(" "), b: ws.slice(h).join(" "), ref: `Psalmi ${p.n}:${vi + 1}` });
      }
      return out;
    }
    function play() {
      const S = { lv: 0, score: 0, st: [], mistakes: 0 };
      const level = () => {
        if (S.lv >= LEVELS.length) return end();
        const n = LEVELS[S.lv], P = pairs(n);
        const cards = shuffle(P.flatMap((p, i) => [{ id: i, side: "a", t: p.a + " …" }, { id: i, side: "b", t: "… " + p.b }]));
        const cols = n <= 5 ? 2 : n === 6 ? 3 : 4;
        const root = X.render(`${X.hud({ left: `Niveli ${S.lv + 1}/${LEVELS.length}`, mid: `<span id="lxMv">0</span> lëvizje`, score: S.score })}
          <p class="lx-peek" id="lxPeek">Kujto vendet…</p>
          <div class="lx-mgrid cols-${cols}" style="--n:${n}">${cards.map((c, i) => `<div class="lx-mc peek" role="button" tabindex="0" style="--i:${i}" data-i="${i}" data-id="${c.id}" aria-label="Kartë"><span class="lx-cf lx-back">✠</span><span class="lx-cf lx-front">${esc(c.t)}</span></div>`).join("")}</div>
          <p class="lx-ref" id="lxRef">&nbsp;</p>
          <div class="lx-after" id="lxAfter"></div>`);
        const els = X.qa(".lx-mc", root);
        let first = null, lock = true, moves = 0, mistakes = 0, found = 0;
        const t0 = Date.now() + 0;
        const peekMs = 1500 + n * 450;
        X.later(() => { els.forEach((e) => e.classList.remove("peek")); X.q("#lxPeek", root).textContent = "Gjej çiftet: fillimi dhe fundi i vargut"; lock = false; }, peekMs);
        const tStart = Date.now() + peekMs;
        els.forEach((el) => el.addEventListener("click", () => {
          if (lock || el.classList.contains("open") || el.classList.contains("done")) return;
          el.classList.add("open"); ctx.haptic(8);
          if (!first) { first = el; return; }
          moves++; X.q("#lxMv", root).textContent = moves;
          const a = first; first = null; lock = true;
          const ca = cards[+a.dataset.i], cb = cards[+el.dataset.i];
          if (ca.id === cb.id && ca.side !== cb.side) {
            found++; a.classList.add("done"); el.classList.add("done"); a.classList.remove("open"); el.classList.remove("open");
            ctx.haptic([20, 30, 40], true);
            const r = el.getBoundingClientRect(); fx.burst(r.left + r.width / 2, r.top + r.height / 2, 14);
            X.q("#lxRef", root).textContent = P[ca.id].ref;
            lock = false;
            if (found >= n) done();
          } else {
            mistakes++; S.mistakes++;
            X.later(() => { a.classList.add("bad"); el.classList.add("bad"); }, 150);
            X.later(() => { [a, el].forEach((e) => e.classList.remove("open", "bad")); lock = false; }, 950);
          }
        }));
        const done = () => {
          const sec = Math.max(0, (Date.now() - tStart) / 1000);
          const pts = Math.max(20, n * 50 - mistakes * 10 + Math.max(0, Math.round(n * 12 - sec)));
          S.score += pts; X.setScore(S.score);
          const st = mistakes <= 1 ? 3 : mistakes <= n ? 2 : 1; S.st.push(st);
          ctx.haptic([30, 50, 30, 50, 120], true); fx.flash("ok"); fx.burst(innerWidth / 2, innerHeight * 0.45, 24);
          S.lv++;
          X.q("#lxAfter", root).innerHTML = `<p class="lx-who ok">+${pts} · <span class="lx-st">${stars(st)}</span></p><button class="btn primary" id="lxNext">${S.lv >= LEVELS.length ? "Përfundo" : "Niveli tjetër ›"}</button>`;
          X.q("#lxNext", root).addEventListener("click", () => { ctx.haptic(10); level(); });
        };
      };
      const end = () => {
        const avg = S.st.reduce((a, b) => a + b, 0) / Math.max(1, S.st.length);
        X.finish({ score: S.score, st: Math.round(avg), lines: [`${S.mistakes} gabime gjithsej`] });
      };
      level();
    }
  }

  /* =====================================================================
     4. VIJA E VITIT — rendit kujtimet e Sinaksarit
     ===================================================================== */
  const DATE_RX = /\b\d{1,2}\s+(janar|shkurt|mars|prill|maj|qershor|korrik|gusht|shtator|tetor|nëntor|dhjetor)/i;
  function cleanIntro(x) {
    let t = x.replace(/^Më\s+\d+\s+të\s+këtij\s+muaji,\s*/i, "").trim();
    if (!t) return null;
    const cuts = [...t.matchAll(/[,;]\s|\.(\s|$)/g)].map((m) => m.index);
    let end = cuts.find((i) => i >= 22);
    if (end == null) end = t.length;
    t = t.slice(0, end).replace(/[.,;:\s]+$/, "");
    if (t.length > 110) t = t.slice(0, 107).replace(/\s+\S*$/, "") + "…";
    if (t.length < 14 || DATE_RX.test(t) || /\*/.test(t)) return null;
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  const SX = {};
  async function sinaksari(ctx, m) {
    const k = "sinaksari_" + pad2(m);
    if (!SX[k]) {
      const j = await ctx.load(k);
      const days = [];
      ((j && j.days) || []).forEach((d) => { const i = (d.blocks || []).find((b) => b.t === "intro"); const t = i && cleanIntro(i.x); if (t) days.push({ m, d: d.d, t }); });
      SX[k] = days;
    }
    return SX[k];
  }

  async function gVija(X) {
    const { ctx, esc } = X;
    X.intro(play);
    const COUNTS = [3, 3, 4, 4, 5, 5];
    function play() {
      const S = { r: 0, lives: 3, score: 0, done: 0, combo: 0, hint: 1 };
      const round = async () => {
        if (S.r >= COUNTS.length) return end();
        const n = COUNTS[S.r];
        X.render(`<p class="lx-peek">Po hapet kalendari…</p>`);
        let months = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]).slice(0, S.r >= 4 ? n - 1 : n);
        if (S.r >= 4) months.push(months[0]);
        const items = [];
        for (const m of months) {
          const days = await sinaksari(ctx, m);
          if (!X.alive()) return;
          if (!days.length) continue;
          let d; for (let t = 0; t < 20; t++) { d = pick(days); if (!items.some((x) => x.m === d.m && Math.abs(x.d - d.d) < 6)) break; }
          items.push(d);
        }
        if (items.length < 3) { X.render(`<p class="lx-empty">Teksti nuk u ngarkua.</p>`); return; }
        const sorted = items.slice().sort((a, b) => a.m * 40 + a.d - (b.m * 40 + b.d));
        const pool = shuffle(items.slice());
        const root = X.render(`${X.hud({ left: `<span class="lx-lives">${"❤".repeat(S.lives)}<i>${"❤".repeat(3 - S.lives)}</i></span>`, mid: `Vija ${S.r + 1}/${COUNTS.length}`, score: S.score, combo: S.combo })}
          <p class="lx-peek">Prek kujtimin që bie më herët në vit</p>
          <ol class="lx-tl">${sorted.map((_, i) => `<li class="lx-slot" data-s="${i}"><span class="lx-node">${i + 1}</span><div class="lx-slot-b"><em>${i === 0 ? "Më herët në vit" : i === sorted.length - 1 ? "Më vonë në vit" : "·"}</em></div></li>`).join("")}</ol>
          <div class="lx-pool">${pool.map((it, i) => `<button class="lx-sc" style="--i:${i}" data-k="${it.m}-${it.d}"><span>${esc(it.t)}</span><b class="lx-mo">${MUAJT[it.m - 1]}</b></button>`).join("")}</div>
          <div class="lx-tools"><button class="lx-tool" id="lxHint"${S.hint ? "" : " disabled"}>💡 Shfaq muajt</button></div>
          <div class="lx-after" id="lxAfter"></div>`);
        let nextIdx = 0, busy = false;
        X.q("#lxHint", root).addEventListener("click", (e) => { if (!S.hint) return; S.hint = 0; e.currentTarget.disabled = true; root.classList.add("show-mo"); ctx.haptic(8); });
        X.qa(".lx-sc", root).forEach((b) => b.addEventListener("click", () => {
          if (busy || b.disabled) return;
          const target = sorted[nextIdx];
          if (b.dataset.k === `${target.m}-${target.d}`) {
            b.disabled = true; ctx.haptic([18, 30, 30], true); S.combo++;
            const slot = X.q(`.lx-slot[data-s="${nextIdx}"]`, root);
            const pts = Math.round(12 * (1 + S.r * 0.4) * (1 + (S.combo - 1) * 0.2));
            S.score += pts; X.setScore(S.score, S.combo);
            slot.classList.add("filled");
            slot.querySelector(".lx-slot-b").innerHTML = `<span>${esc(target.t)}</span><b class="lx-date">${target.d} ${MUAJT[target.m - 1]}</b>`;
            const r = slot.getBoundingClientRect(); fx.burst(r.left + 30, r.top + r.height / 2, 10); fx.float(slot, "+" + pts);
            b.classList.add("gone");
            nextIdx++;
            if (nextIdx >= sorted.length) {
              busy = true; S.done++; S.r++; S.score += 30; X.setScore(S.score, S.combo); ctx.haptic([30, 50, 30, 50, 120], true); fx.flash("ok");
              X.q("#lxAfter", root).innerHTML = `<p class="lx-who ok">Vija u plotësua · +30</p><button class="btn primary" id="lxNext">${S.r >= COUNTS.length ? "Përfundo" : "Vija tjetër ›"}</button>`;
              X.q("#lxNext", root).addEventListener("click", () => { ctx.haptic(10); round(); });
            }
          } else {
            S.combo = 0; S.lives--; X.setScore(S.score, 0);
            b.classList.remove("wrong"); void b.offsetWidth; b.classList.add("wrong");
            ctx.haptic([50, 40, 90], true); fx.flash("bad");
            const lv = X.q(".lx-lives", root); lv.innerHTML = `${"❤".repeat(S.lives)}<i>${"❤".repeat(3 - S.lives)}</i>`;
            if (S.lives <= 0) { busy = true; X.later(end, 900); }
          }
        }));
      };
      const end = () => {
        const st = S.done >= 6 ? 3 : S.done >= 4 ? 2 : S.done >= 2 ? 1 : 0;
        X.finish({ score: S.score, st, lines: [`${S.done} nga ${COUNTS.length} vija të plotësuara`] });
      };
      round();
    }
  }

  /* =====================================================================
     5. FJALËKËRKIMI — fjalët e një vargu në rrjetë
     ===================================================================== */
  const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]];
  const PUZ = [
    { n: 6, w: 3, dirs: 2, secs: 100, min: 4, max: 6 },
    { n: 7, w: 4, dirs: 3, secs: 120, min: 4, max: 7 },
    { n: 8, w: 5, dirs: 4, secs: 140, min: 4, max: 8 },
    { n: 8, w: 6, dirs: 8, secs: 160, min: 4, max: 8 },
  ];
  async function gKerko(X) {
    const { ctx, esc } = X;
    const ps = await psalms(ctx);
    if (!X.alive()) return;
    if (!ps || !ps.psalms) { X.render(`<p class="lx-empty">Teksti nuk u ngarkua.</p>`); return; }
    X.intro(play);
    function make(cfg) {
      for (let t = 0; t < 500; t++) {
        const p = ps.psalms[rnd(ps.psalms.length)], vi = rnd(p.v.length), v = p.v[vi];
        if (v.length < 55 || v.length > 200) continue;
        const rx = new RegExp("^[a-zçë]{" + cfg.min + "," + cfg.max + "}$");
        const toks = [...new Set([...v.matchAll(/[\p{L}’']+/gu)].map((m) => m[0]).filter((w) => rx.test(w) && !STOP.has(w)))];
        if (toks.length < cfg.w) continue;
        const words = shuffle(toks).slice(0, cfg.w).map((w) => w.toUpperCase()).sort((a, b) => b.length - a.length);
        const g = place(cfg, words, v);
        if (g) return { p, vi, v, words, grid: g };
      }
      return null;
    }
    function place(cfg, words, verse) {
      const n = cfg.n, grid = Array(n * n).fill(""), dirs = DIRS.slice(0, cfg.dirs);
      for (const w of words) {
        let ok = false;
        for (let t = 0; t < 250 && !ok; t++) {
          const [dx, dy] = pick(dirs), L = w.length;
          const sx = rnd(n), sy = rnd(n), ex = sx + dx * (L - 1), ey = sy + dy * (L - 1);
          if (ex < 0 || ex >= n || ey < 0 || ey >= n) continue;
          let fit = true;
          for (let k = 0; k < L; k++) { const c = grid[(sy + dy * k) * n + sx + dx * k]; if (c && c !== w[k]) { fit = false; break; } }
          if (!fit) continue;
          for (let k = 0; k < L; k++) grid[(sy + dy * k) * n + sx + dx * k] = w[k];
          ok = true;
        }
        if (!ok) return null;
      }
      const pool = [...new Set([...verse.toUpperCase()].filter((c) => /\p{L}/u.test(c)))].concat("AEIT".split(""));
      for (let i = 0; i < grid.length; i++) if (!grid[i]) grid[i] = pick(pool);
      return grid;
    }
    function play() {
      const S = { r: 0, score: 0, solved: 0, hint: 1 };
      const puzzle = () => {
        if (S.r >= PUZ.length) return end();
        const cfg = PUZ[S.r], Z = make(cfg);
        if (!Z) { X.render(`<p class="lx-empty">Nuk u gjet varg i përshtatshëm.</p>`); return; }
        const n = cfg.n, found = new Map();
        const root = X.render(`${X.hud({ left: `Rrjeta ${S.r + 1}/${PUZ.length}`, mid: `<span id="lxLeft">${Z.words.length}</span> fjalë`, score: S.score })}
          <div class="lx-time"><i id="lxBar"></i></div>
          <div class="lx-words">${Z.words.map((w) => `<span class="lx-wd" data-w="${w}">${w}</span>`).join("")}</div>
          <div class="lx-sgrid" style="--n:${n}" id="lxGrid">${Z.grid.map((c, i) => `<div class="lx-gc" data-i="${i}">${c}</div>`).join("")}</div>
          <div class="lx-tools"><button class="lx-tool" id="lxHint"${S.hint ? "" : " disabled"}>💡 Shfaq një shkronjë të parë</button></div>
          <div class="lx-after" id="lxAfter"></div>`);
        const gridEl = X.q("#lxGrid", root), cells = X.qa(".lx-gc", root);
        let drag = null, over = false, tm = null;
        const idxOf = (x, y) => y * n + x;
        const paintSel = (list) => { cells.forEach((c) => c.classList.remove("sel")); list.forEach((i) => cells[i].classList.add("sel")); };
        const posOf = (e) => { const r = gridEl.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * n, (e.clientY - r.top) / r.height * n]; };
        const line = (sx, sy, fx2, fy2) => {
          const dx = fx2 - (sx + 0.5), dy = fy2 - (sy + 0.5);
          if (Math.hypot(dx, dy) < 0.6) return [idxOf(sx, sy)];
          const k = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)), ddx = Math.round(Math.cos(k * Math.PI / 4)), ddy = Math.round(Math.sin(k * Math.PI / 4));
          const len = Math.max(0, Math.round((dx * ddx + dy * ddy) / (ddx * ddx + ddy * ddy)));
          const out = [idxOf(sx, sy)];
          for (let i = 1; i <= len; i++) { const x = sx + ddx * i, y = sy + ddy * i; if (x < 0 || x >= n || y < 0 || y >= n) break; out.push(idxOf(x, y)); }
          return out;
        };
        gridEl.addEventListener("pointerdown", (e) => {
          if (over) return; const [px, py] = posOf(e), x = Math.floor(px), y = Math.floor(py);
          if (x < 0 || y < 0 || x >= n || y >= n) return;
          try { gridEl.setPointerCapture(e.pointerId); } catch (er) { /* */ }
          drag = { x, y, list: [idxOf(x, y)] }; paintSel(drag.list); ctx.haptic(5); e.preventDefault();
        });
        gridEl.addEventListener("pointermove", (e) => {
          if (!drag) return; const [px, py] = posOf(e);
          const list = line(drag.x, drag.y, px, py);
          if (list.length !== drag.list.length) ctx.haptic(3);
          drag.list = list; paintSel(list);
        });
        const release = () => {
          if (!drag) return; const list = drag.list; drag = null; paintSel([]);
          const s = list.map((i) => Z.grid[i]).join(""), rs = [...s].reverse().join("");
          const w = Z.words.find((x) => !found.has(x) && (x === s || x === rs));
          if (w && list.length > 1) {
            const ci = found.size % 6; found.set(w, ci);
            list.forEach((i) => { cells[i].classList.add("found", "f" + ci); });
            const chip = X.q(`.lx-wd[data-w="${w}"]`, root); chip && chip.classList.add("done");
            const pts = 40 * (S.r + 1) + w.length * 3; S.score += pts; X.setScore(S.score);
            X.q("#lxLeft", root).textContent = Z.words.length - found.size;
            ctx.haptic([20, 30, 40], true);
            const c = cells[list[list.length - 1]]; fx.float(c, "+" + pts); const r = c.getBoundingClientRect(); fx.burst(r.left + r.width / 2, r.top + r.height / 2, 10);
            if (found.size >= Z.words.length) fin(true);
          } else if (list.length > 1) { ctx.haptic(6); }
        };
        gridEl.addEventListener("pointerup", release);
        gridEl.addEventListener("pointercancel", release);
        const fin = (win) => {
          if (over) return; over = true; tm && tm.stop();
          let bonus = 0;
          if (win) { bonus = Math.max(0, Math.round(tm ? tm.left() : 0)) * 2; S.solved++; S.score += bonus; X.setScore(S.score); ctx.haptic([30, 50, 30, 50, 120], true); fx.flash("ok"); fx.burst(innerWidth / 2, innerHeight * 0.4, 24); }
          else { Z.words.filter((w) => !found.has(w)).forEach((w) => { X.q(`.lx-wd[data-w="${w}"]`, root).classList.add("miss"); }); ctx.haptic([60, 50, 120], true); }
          S.r++; S.hint = S.hint;
          X.q("#lxAfter", root).innerHTML = `<p class="lx-versefull">${esc(Z.v)}<small>${esc(`Psalmi ${Z.p.n}:${Z.vi + 1}`)}</small></p><p class="lx-who ${win ? "ok" : "no"}">${win ? `Rrjeta u plotësua · +${bonus} kohë` : "Koha mbaroi"}</p><a class="btn" href="#/psaltiri/${Z.p.n}">${ctx.icon("book")}<span>Psalmi</span></a><button class="btn primary" id="lxNext">${S.r >= PUZ.length ? "Përfundo" : "Rrjeta tjetër ›"}</button>`;
          X.q("#lxNext", root).addEventListener("click", () => { ctx.haptic(10); puzzle(); });
        };
        tm = X.timeBar(cfg.secs, () => fin(false));
        X.q("#lxHint", root).addEventListener("click", (e) => {
          if (!S.hint || over) return; S.hint = 0; e.currentTarget.disabled = true;
          const w = Z.words.find((x) => !found.has(x)); if (!w) return;
          for (let i = 0; i < cells.length; i++) {
            // gjej fillimin e fjalës në rrjetë: kërko çdo drejtim
            for (const [dx, dy] of DIRS) {
              const sx = i % n, sy = Math.floor(i / n); let ok = true;
              for (let k = 0; k < w.length; k++) { const x = sx + dx * k, y = sy + dy * k; if (x < 0 || y < 0 || x >= n || y >= n || Z.grid[idxOf(x, y)] !== w[k]) { ok = false; break; } }
              if (ok) { cells[i].classList.add("hint"); ctx.haptic(10); return; }
            }
          }
        });
      };
      const end = () => {
        const st = S.solved >= 4 ? 3 : S.solved >= 3 ? 2 : S.solved >= 1 ? 1 : 0;
        X.finish({ score: S.score, st, lines: [`${S.solved} nga ${PUZ.length} rrjeta të plotësuara`] });
      };
      puzzle();
    }
  }

  /* =====================================================================
     LOJËRAT 6–15 — vetëm nga tekstet e aplikacionit:
     Ungjilli (data/ungjilli), Psaltiri, Sinaksari (sinaksari_MM), të kremtet (nextFeasts),
     librat e Shkrimit (BIBLE_BOOKS_DK + NT_KOASH) dhe ikonat e paketuara (img/…).
     ===================================================================== */
  const MU = MUAJT.map((m) => m.toLowerCase());
  const DAY = 86400000;
  const fold = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const ding = (ctx, n, v) => { try { ctx.sfx && ctx.sfx.bells(n || 2, v || 0.45); } catch (e) { /* */ } };
  const livesH = (n) => `<span class="lx-lives">${"❤".repeat(Math.max(0, n))}<i>${"❤".repeat(Math.max(0, 3 - n))}</i></span>`;
  const fmtD = (d, y) => `${d.getDate()} ${MU[d.getMonth()]}${y ? " " + d.getFullYear() : ""}`;
  // drejtshkrimi i autorit: «Thesalonikasve», «Pohuesi»
  const spell = (s) => String(s).replace(/Selanikas/g, "Thesalonikas").replace(/(?<!\p{L})([Kk])onfesor(\p{L}*)/gu, (m, k, e) => (k === "K" ? "Pohues" : "pohues") + e);
  const nGab = (n) => n === 1 ? "1 gabim" : `${n} gabime`;
  const nextBtn = (last, txt) => `<button class="btn primary" id="lxNext">${last ? "Përfundo" : txt || "Tjetra ›"}</button>`;
  // FLIP: elementi rrëshqet nga vendi i vjetër te i riu (vetëm transform)
  function flip(els, mutate) {
    const r0 = new Map(els.map((e) => [e, e.getBoundingClientRect()]));
    mutate();
    if (REDUCED()) return;
    els.forEach((e) => {
      const a = r0.get(e); if (!e.isConnected || !a) return;
      const b = e.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
      if (!dx && !dy) return;
      e.style.transition = "none"; e.style.transform = `translate(${dx}px,${dy}px)`;
      requestAnimationFrame(() => requestAnimationFrame(() => { e.style.transition = "transform .42s cubic-bezier(.2,.8,.2,1)"; e.style.transform = ""; }));
    });
  }
  const wordsOf = (s, min, max) => [...String(s).matchAll(/[\p{L}’']+/gu)].filter((m) => m[0].length >= min && m[0].length <= max && /^\p{Ll}+$/u.test(m[0]) && !STOP.has(m[0]));
  const uniqW = (ms) => { const o = []; ms.forEach((m) => { if (!o.some((u) => u[0] === m[0])) o.push(m); }); return o; };
  const sentencesOf = (s) => String(s).replace(/\s+/g, " ").split(/(?<=[.!?;])\s+(?=[\p{Lu}„“"«])/u).map((x) => x.trim()).filter(Boolean);

  /* ---------- burimet ---------- */
  let UGP = null;
  async function gospelPool(ctx) {
    if (UGP) return UGP;
    const u = await ctx.load("ungjilli"), seen = new Set(), out = [];
    ((u && u.sections) || []).forEach((s) => (s.items || []).forEach((it) => (it.v || []).forEach((v) => sentencesOf(v).forEach((t) => {
      if (t.length < 45 || t.length > 140 || seen.has(t) || /^\d/.test(t)) return;
      seen.add(t); out.push({ t, src: s.title });
    }))));
    UGP = out; return out;
  }
  // shenjtorët e Sinaksarit me ditën e kujtimit dhe jetën (vetëm titujt që janë emra shenjtorësh)
  const NOT_SAINT = /Zot|Krisht|Shpëtimtar|Homeli|Metamorfoz|Theofani$|Kryq|Ikon|Peshqir|Sinod|Etër|Hyjlindëse|^Kujtim|^Lindja|^Fjetja|^Ungjillëzim|^Hyrja|^Rrethprerj|^Mbledhj|^Brezi|^Petku|^Shndërrim|^Lartësim|^Ipapandi|^Gjetja|^Vendosja|^Bartja|^Transf|^Prerja|^Të gjithë|^Martirët|^\d/i;
  const TITLE_W = /^(shën|shenjt\p{L}*|martir\p{L}*|dëshmor\p{L}*|hieromartir\p{L}*|profet\p{L}*|oshënar\p{L}*|apostu\p{L}*|ati|nëna|i|e|të|madh|madhe|ri|re|nga|në)$/iu;
  const SXS = {};
  async function saintsOf(ctx, m) {
    const k = "sinaksari_" + pad2(m);
    if (SXS[k]) return SXS[k];
    const j = await ctx.load(k), list = [], day = {};
    ((j && j.days) || []).forEach((d) => {
      let cur = null; const all = [];
      (d.blocks || []).forEach((b) => {
        if (b.t === "li" || b.t === "h") all.push(b.x);
        if (b.t === "h") {
          const name = spell(b.x.split(/[,(]/)[0].replace(/\s+/g, " ").trim());
          cur = { m, d: d.d, name, p: [] };
          // jo listat e emrave («Apostujt Stakis, Apeli…»): vetëm një shenjtor ose një kujtim me emër të plotë
          if (name.length >= 3 && name.length <= 34 && !NOT_SAINT.test(name) && !/^[^,]+,\s*\p{Lu}/u.test(b.x) && stemsOf(name).length) list.push(cur);
        } else if (b.t === "p" && cur) cur.p.push(spell(b.x));
      });
      day[d.d] = fold(all.join(" "));
    });
    SXS[k] = { list, day }; return SXS[k];
  }
  function stemsOf(name) {
    return name.split(/\s+/).filter((w) => /^\p{Lu}/u.test(w) && w.length >= 3 && !TITLE_W.test(w)).map((w) => { const f = fold(w); return f.slice(0, Math.max(3, f.length - (f.length > 5 ? 2 : 1))); });
  }
  const hasStem = (txt, stems) => stems.some((s) => new RegExp("(^|[^a-z])" + s.replace(/[^a-z]/g, "")).test(txt));
  const maskName = (t, stems) => t.replace(/[\p{L}’']+/gu, (w) => { const f = fold(w); return stems.some((s) => f.startsWith(s) && f.length <= s.length + 4) ? "▁▁▁" : w; });
  // të kremtet që vijnë (nga «Deri në festë»): emri, data, grupi
  function feastsAhead(ctx, days) {
    let L = []; try { L = ctx.feasts ? ctx.feasts() : []; } catch (e) { L = []; }
    const now = Date.now(), seen = new Set(), dk = new Set(), out = [];
    L.forEach((f) => {
      if (days && f.d - now > days * DAY) return;
      const k = f.d.toDateString();
      if (seen.has(f.name) || dk.has(k)) return;
      seen.add(f.name); dk.add(k); out.push(f);
    });
    return out;
  }
  const ICON_FALLBACK = ["img/krishti/02.webp", "img/krishti/04.webp", "img/krishti/06.webp", "img/krishti/08.webp", "img/krishti/10.webp"].concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => `img/hyjlindesja/${pad2(i)}.webp`));

  /* =====================================================================
     6. PLOTËSO UNGJILLIN — pllakat e fjalëve në vargun e Ungjillit
     ===================================================================== */
  async function gFjalet(X) {
    const { ctx, esc } = X;
    const pool = await gospelPool(ctx);
    if (!X.alive()) return;
    if (pool.length < 20) { X.render(`<p class="lx-empty">Teksti nuk u ngarkua.</p>`); return; }
    X.intro(play);
    const NS = [2, 3, 3, 4, 4, 5];
    function make(n) {
      for (let t = 0; t < 400; t++) {
        const s = pick(pool), u = uniqW(wordsOf(s.t, 4, 11));
        if (u.length < n + 1) continue;
        const hide = shuffle(u.slice()).slice(0, n).sort((a, b) => a.index - b.index);
        const dec = [];
        for (let k = 0; k < 60 && dec.length < 2; k++) { const o = wordsOf(pick(pool).t, 4, 11); const w = o.length && pick(o)[0]; if (w && !hide.some((h) => h[0] === w) && !dec.includes(w)) dec.push(w); }
        return { s, hide, dec };
      }
      return null;
    }
    function play() {
      const S = { r: 0, score: 0, ok: 0, combo: 0, maxCombo: 0, miss: 0 };
      const round = () => {
        if (S.r >= NS.length) return end();
        const n = NS[S.r], Z = make(n);
        if (!Z) { X.render(`<p class="lx-empty">Teksti nuk u ngarkua.</p>`); return; }
        let html = "", pos = 0;
        Z.hide.forEach((m, i) => { html += esc(Z.s.t.slice(pos, m.index)) + `<button class="lx-gap2" data-g="${i}" aria-label="Vend bosh"><span></span></button>`; pos = m.index + m[0].length; });
        html += esc(Z.s.t.slice(pos));
        const tiles = shuffle([...Z.hide.map((m) => m[0]), ...Z.dec]);
        const root = X.render(`${X.hud({ left: `Vargu ${S.r + 1}/${NS.length}`, mid: `${n} fjalë`, score: S.score, combo: S.combo })}
          <div class="lx-time"><i id="lxBar"></i></div>
          <section class="lx-q"><p class="eyebrow">${esc(Z.s.src)}</p><p class="lx-quote lx-fill">${html}</p></section>
          <div class="lx-tiles">${tiles.map((w, i) => `<button class="lx-tile2" style="--i:${i}" data-t="${i}">${esc(w)}</button>`).join("")}</div>
          <div class="lx-after" id="lxAfter"></div>`);
        const gaps = X.qa(".lx-gap2", root), tEls = X.qa(".lx-tile2", root), fill = new Array(n).fill(-1);
        let over = false, wrongs = 0, tm = null, want = -1;
        const put = (gi, ti) => {
          fill[gi] = ti; const g = gaps[gi];
          g.firstChild.textContent = ti < 0 ? "" : tiles[ti];
          g.classList.toggle("on", ti >= 0); g.classList.remove("cur");
          if (ti >= 0) { tEls[ti].classList.add("used"); g.classList.remove("pop"); void g.offsetWidth; g.classList.add("pop"); }
        };
        const check = () => {
          if (fill.some((x) => x < 0)) return;
          const bad = [];
          fill.forEach((ti, gi) => { if (tiles[ti] === Z.hide[gi][0]) gaps[gi].classList.add("ok"); else bad.push(gi); });
          if (!bad.length) return finish(true);
          wrongs++; S.miss++; S.combo = 0; X.setScore(S.score, 0);
          ctx.haptic([40, 30, 70], true); fx.flash("bad");
          bad.forEach((gi) => gaps[gi].classList.add("bad"));
          X.later(() => bad.forEach((gi) => { const ti = fill[gi]; gaps[gi].classList.remove("bad"); put(gi, -1); tEls[ti].classList.remove("used"); }), 650);
        };
        tEls.forEach((b) => b.addEventListener("click", () => {
          if (over || b.classList.contains("used")) return;
          let gi = want >= 0 && fill[want] < 0 ? want : fill.indexOf(-1);
          if (gi < 0) return;
          want = -1; ctx.haptic(8); put(gi, +b.dataset.t); check();
        }));
        gaps.forEach((g, gi) => g.addEventListener("click", () => {
          if (over || g.classList.contains("ok")) return;
          if (fill[gi] >= 0) { const ti = fill[gi]; put(gi, -1); tEls[ti].classList.remove("used"); ctx.haptic(6); }
          gaps.forEach((x) => x.classList.remove("cur")); want = gi; g.classList.add("cur");
        }));
        const finish = (win) => {
          if (over) return; over = true; tm && tm.stop();
          tEls.forEach((b) => (b.disabled = true));
          let pts = 0;
          if (win) {
            const left = tm ? Math.max(0, tm.left()) : 0;
            S.ok++; if (!wrongs) { S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo); }
            pts = Math.round((15 * n + left * 1.5) * (1 + Math.max(0, S.combo - 1) * 0.15));
            S.score += pts; X.setScore(S.score, S.combo);
            ctx.haptic([20, 40, 40], true); fx.flash("ok"); ding(ctx, 2);
            const q = X.q(".lx-q", root); q.classList.add("won"); const r = q.getBoundingClientRect(); fx.burst(r.left + r.width / 2, r.top + r.height / 2, 20);
          } else {
            S.combo = 0; X.setScore(S.score, 0);
            gaps.forEach((g, gi) => { if (!g.classList.contains("ok")) { g.firstChild.textContent = Z.hide[gi][0]; g.classList.add("on", "no"); } });
            ctx.haptic([60, 50, 120], true);
          }
          S.r++;
          X.q("#lxAfter", root).innerHTML = `<p class="lx-who ${win ? "ok" : "no"}">${win ? `+${pts}` : "Koha mbaroi"}</p>${nextBtn(S.r >= NS.length, "Vargu tjetër ›")}`;
          X.q("#lxNext", root).addEventListener("click", () => { ctx.haptic(10); round(); });
        };
        tm = X.timeBar(30 + n * 6, () => finish(false));
      };
      const end = () => {
        const st = S.ok >= 6 && S.miss <= 1 ? 3 : S.ok >= 4 ? 2 : S.ok >= 2 ? 1 : 0;
        X.finish({ score: S.score, st, lines: [`${S.ok} nga ${NS.length} vargje · kombinimi më i gjatë ${S.maxCombo}`] });
      };
      round();
    }
  }

  /* =====================================================================
     7. RAFTI I LIBRAVE — vendos librin e Shkrimit në vendin e tij
     ===================================================================== */
  async function gLibrat(X) {
    const { ctx, esc } = X;
    const B = ctx.bible;
    if (!B || !B.ot || !B.nt) { X.render(`<p class="lx-empty">Teksti nuk u ngarkua.</p>`); return; }
    const OT = B.ot.map((b, i) => ({ k: b[0], n: spell(b[1]), o: i, t: "v" }));
    const NT = B.nt.map((b, i) => ({ k: b[0], n: spell(b[2]), o: 100 + i, t: "r" }));
    const ROUNDS = [{ src: NT, n: 6, name: "Dhiata e Re" }, { src: OT, n: 6, name: "Dhiata e Vjetër" }, { src: OT.concat(NT), n: 7, name: "Dhiata e Vjetër dhe e Re" }];
    X.intro(play);
    function play() {
      const S = { r: 0, lives: 3, score: 0, ok: 0, all: 0, combo: 0, maxCombo: 0, shelves: 0 };
      const round = () => {
        if (S.r >= ROUNDS.length || S.lives <= 0) return end();
        const R = ROUNDS[S.r], deck = shuffle(R.src.slice()).slice(0, R.n + 1), shelf = [deck.shift()];
        const root = X.render(`${X.hud({ left: livesH(S.lives), mid: `Rafti ${S.r + 1}/${ROUNDS.length}`, score: S.score, combo: S.combo })}
          <section class="lx-q lx-cur"><p class="eyebrow">${esc(R.name)}</p><p class="lx-book-now" id="lxNow"></p><p class="lx-ask"><span id="lxLeft">${deck.length}</span> libra · ku shkon?</p></section>
          <ol class="lx-shelf" id="lxShelf" aria-label="Rafti"></ol>
          <div class="lx-after" id="lxAfter"></div>`);
        const shelfEl = X.q("#lxShelf", root), nowEl = X.q("#lxNow", root), els = new Map();
        let cur = null, busy = false;
        const gap = (i) => { const li = document.createElement("li"); li.className = "lx-gapb"; li.innerHTML = `<button data-at="${i}" aria-label="Vendose këtu"><i>＋</i></button>`; return li; };
        const draw = () => flip([...els.values()], () => {
          const fr = document.createDocumentFragment();
          shelf.forEach((b, i) => {
            if (!busy) fr.appendChild(gap(i));
            let e = els.get(b.k);
            if (!e) { e = document.createElement("li"); e.className = `lx-bkr t-${b.t}${b.bad ? " bad" : ""} new`; e.innerHTML = `<span>${esc(b.n)}</span>`; els.set(b.k, e); X.later(() => e.classList.remove("new"), 600); }
            fr.appendChild(e);
          });
          if (!busy) fr.appendChild(gap(shelf.length));
          shelfEl.replaceChildren(fr);
        });
        const deal = () => {
          cur = deck.shift();
          X.q("#lxLeft", root).textContent = deck.length + 1;
          nowEl.innerHTML = `<span class="lx-bk t-${cur.t}">${esc(cur.n)}</span>`;
          draw();
        };
        shelfEl.addEventListener("click", (e) => {
          const b = e.target.closest("[data-at]"); if (!b || busy || !cur) return;
          const at = +b.dataset.at, c = cur;
          const right = (at === 0 || shelf[at - 1].o < c.o) && (at === shelf.length || c.o < shelf[at].o);
          S.all++;
          if (right) {
            S.ok++; S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
            const pts = Math.round((10 + shelf.length * 4) * (1 + (S.combo - 1) * 0.2));
            S.score += pts; X.setScore(S.score, S.combo);
            shelf.splice(at, 0, c); ctx.haptic([18, 30, 30], true);
            const r = b.getBoundingClientRect(); fx.burst(r.left + r.width / 2, r.top + r.height / 2, 12); fx.float(b, "+" + pts);
          } else {
            S.combo = 0; S.lives--; X.setScore(S.score, 0);
            c.bad = 1; let k = 0; while (k < shelf.length && shelf[k].o < c.o) k++; shelf.splice(k, 0, c);
            ctx.haptic([50, 40, 90], true); fx.flash("bad");
            const q = X.q(".lx-q", root); q.classList.remove("shake"); void q.offsetWidth; q.classList.add("shake");
            X.q(".lx-lives", root).outerHTML = livesH(S.lives);
          }
          cur = null;
          if (S.lives <= 0) { busy = true; draw(); X.later(end, 1100); return; }
          if (!deck.length) {
            busy = true; draw(); S.r++; S.shelves++;
            nowEl.innerHTML = `<span class="lx-bk done">✓</span>`;
            S.score += 30; X.setScore(S.score, S.combo); fx.flash("ok"); ding(ctx, 3); ctx.haptic([30, 50, 30, 50, 120], true);
            X.q("#lxAfter", root).innerHTML = `<p class="lx-who ok">Rafti u mbush · +30</p>${nextBtn(S.r >= ROUNDS.length, "Rafti tjetër ›")}`;
            X.q("#lxNext", root).addEventListener("click", () => { ctx.haptic(10); round(); });
            return;
          }
          deal();
        });
        deal();
      };
      const end = () => {
        const st = S.lives >= 3 && S.shelves >= 3 ? 3 : S.shelves >= 3 ? 2 : S.ok >= 6 ? 1 : 0;
        X.finish({ score: S.score, st, lines: [`${S.ok} nga ${S.all} libra në vendin e duhur · ${S.shelves === 1 ? "1 raft" : S.shelves + " rafte"}`] });
      };
      round();
    }
  }

  /* =====================================================================
     8. SHKRUAJ PSALMIN — shkrim i shpejtë i vargut
     ===================================================================== */
  async function gShkruaj(X) {
    const { ctx, esc } = X;
    const ps = await psalms(ctx);
    if (!X.alive()) return;
    if (!ps || !ps.psalms) { X.render(`<p class="lx-empty">Teksti nuk u ngarkua.</p>`); return; }
    X.intro(play);
    const LEN = [[35, 70], [60, 100], [90, 140]];
    function play() {
      const S = { r: 0, score: 0, letters: 0, sec: 0, errs: 0, done: 0 };
      const round = () => {
        if (S.r >= LEN.length) return end();
        let p, vi, v;
        for (let t = 0; t < 400; t++) { p = pick(ps.psalms); vi = rnd(p.v.length); v = p.v[vi]; if (v.length >= LEN[S.r][0] && v.length <= LEN[S.r][1]) break; }
        const chars = [...v], T = chars.filter((c) => /[\p{L}\p{N}]/u.test(c)).map((c) => fold(c)).join("");
        const root = X.render(`${X.hud({ left: `Vargu ${S.r + 1}/${LEN.length}`, mid: `<span id="lxLpm">0</span> shkronja/min`, score: S.score })}
          <section class="lx-q lx-typeq"><p class="eyebrow">${esc(`Psalmi ${p.n}:${vi + 1}`)}</p>
            <p class="lx-quote lx-typev">${chars.map((c) => /[\p{L}\p{N}]/u.test(c) ? `<span class="lt">${esc(c)}</span>` : esc(c)).join("")}</p>
            <div class="lx-typebar"><i id="lxProg"></i></div></section>
          <div class="lx-type"><input id="lxIn" type="text" inputmode="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="Shkruaj vargun këtu…" aria-label="Shkruaj vargun"></div>
          <div class="lx-tools"><button class="lx-tool" id="lxSkip">Kalo vargun</button></div>
          <div class="lx-after" id="lxAfter"></div>`);
        const inp = X.q("#lxIn", root), L = X.qa(".lt", root), prog = X.q("#lxProg", root), lpmEl = X.q("#lxLpm", root);
        let k = 0, t0 = 0, err = false, errs = 0, done = false;
        L[0] && L[0].classList.add("cur");
        const upd = () => {
          if (done) return;
          const U = fold(inp.value).replace(/[^\p{L}\p{N}]/gu, "");
          if (!t0 && U.length) t0 = Date.now();
          let j = 0; while (j < U.length && j < T.length && U[j] === T[j]) j++;
          const bad = U.length > j;
          if (j !== k) {
            for (let i = Math.min(j, k); i < Math.max(j, k); i++) L[i].classList.toggle("on", i < j);
            L[k] && L[k].classList.remove("cur", "bad"); k = j; L[k] && L[k].classList.add("cur");
          }
          if (bad && !err) { errs++; ctx.haptic(25); }
          err = bad; inp.classList.toggle("err", bad); inp.parentNode.classList.toggle("err", bad); L[k] && L[k].classList.toggle("bad", bad);
          prog.style.transform = `scaleX(${k / T.length})`;
          const s = t0 ? (Date.now() - t0) / 1000 : 0; lpmEl.textContent = s > 1 ? Math.round(k / s * 60) : 0;
          if (k >= T.length) finish(true);
        };
        inp.addEventListener("input", upd);
        inp.addEventListener("keydown", (e) => { if (e.key === "Enter") e.preventDefault(); });
        X.q("#lxSkip", root).addEventListener("click", () => { ctx.haptic(10); finish(false); });
        const finish = (win) => {
          if (done) return; done = true; inp.blur(); inp.disabled = true;
          X.q("#lxSkip", root).disabled = true;
          S.r++;
          let msg;
          if (win) {
            const sec = Math.max(1, (Date.now() - t0) / 1000), lpm = T.length / sec * 60, acc = T.length / (T.length + errs);
            const pts = Math.round(T.length * Math.min(3, Math.max(0.5, lpm / 100)) * acc * 2);
            S.score += pts; S.letters += T.length; S.sec += sec; S.errs += errs; S.done++;
            X.setScore(S.score); lpmEl.textContent = Math.round(lpm);
            ctx.haptic([20, 40, 40], true); fx.flash("ok"); ding(ctx, 2);
            const q = X.q(".lx-q", root); q.classList.add("won"); const r = q.getBoundingClientRect(); fx.burst(r.left + r.width / 2, r.top + r.height / 2, 20);
            msg = `<p class="lx-who ok">+${pts} · <b>${Math.round(lpm)}</b> shkronja në minutë · ${Math.round(acc * 100)}% saktë</p>`;
          } else {
            L.forEach((l) => l.classList.add("on")); prog.style.transform = "scaleX(1)";
            msg = `<p class="lx-who no">Vargu u kalua</p>`;
          }
          X.q("#lxAfter", root).innerHTML = `${msg}<a class="btn" href="#/psaltiri/${p.n}">${ctx.icon("book")}<span>Psalmi</span></a>${nextBtn(S.r >= LEN.length, "Vargu tjetër ›")}`;
          X.q("#lxNext", root).addEventListener("click", () => { ctx.haptic(10); round(); });
        };
        try { inp.focus({ preventScroll: true }); } catch (e) { inp.focus(); }
      };
      const end = () => {
        const lpm = S.sec ? S.letters / S.sec * 60 : 0, acc = S.letters ? S.letters / (S.letters + S.errs) : 0;
        let st = S.done < 1 ? 0 : lpm >= 150 ? 3 : lpm >= 90 ? 2 : 1;
        if (S.done < 3) st = Math.min(st, 1); else if (acc < 0.85) st = Math.max(1, st - 1);
        X.finish({ score: S.score, st, lines: [`${S.done} nga ${LEN.length} vargje · ${Math.round(lpm)} shkronja në minutë · ${Math.round(acc * 100)}% saktë`] });
      };
      round();
    }
  }

  /* =====================================================================
     9. UNGJILLI I DITËS — rindërto fjalët e Ungjillit të sotëm
     ===================================================================== */
  async function dayGospel(ctx) {
    try {
      const [tp, ap, ug] = await Promise.all([ctx.load("tipikoja"), ctx.load("apostulli"), ctx.load("ungjilli")]);
      const r = window.Lexime && tp && ug ? window.Lexime.forDate(new Date(), tp, ap, ug) : null;
      const g = r && r.gospel.find((x) => x.item && x.item.v && x.item.v.length);
      if (g) return { today: true, v: g.item.v.join(" "), src: (g.section || "Ungjilli") };
      const secs = ((ug && ug.sections) || []).filter((s) => s.items && s.items.length);
      if (!secs.length) return null;
      const s = pick(secs), it = pick(s.items);
      return { today: false, v: (it.v || []).join(" "), src: s.title };
    } catch (e) { return null; }
  }
  async function gUngjilli(X) {
    const { ctx, esc } = X;
    const G = await dayGospel(ctx);
    if (!X.alive()) return;
    const W = G ? shuffle(uniqW(wordsOf(G.v, 5, 9)).map((m) => m[0])).slice(0, 8) : [];
    if (W.length < 4) { X.render(`<p class="lx-empty">Teksti nuk u ngarkua.</p>`); return; }
    X.intro(play);
    const sents = sentencesOf(G.v);
    function play() {
      const S = { r: 0, score: 0, ok: 0, combo: 0, maxCombo: 0, hint: 2 };
      const round = () => {
        if (S.r >= W.length) return end();
        const w = W[S.r], letters = [...w];
        let order; for (let t = 0; t < 20; t++) { order = shuffle(letters.map((_, i) => i)); if (order.some((x, i) => letters[x] !== letters[i])) break; }
        const root = X.render(`${X.hud({ left: `Fjala ${S.r + 1}/${W.length}`, mid: esc(G.src), score: S.score, combo: S.combo })}
          <div class="lx-time"><i id="lxBar"></i></div>
          <section class="lx-q lx-anaq"><p class="eyebrow">${G.today ? "Ungjilli i ditës" : "Ungjilli"}</p>
            <div class="lx-slots" style="--n:${letters.length}">${letters.map(() => `<i class="lx-ls"></i>`).join("")}</div></section>
          <div class="lx-ana" style="--n:${letters.length}">${order.map((x, i) => `<button class="lx-lt" style="--i:${i}" data-c="${esc(letters[x])}">${esc(letters[x].toUpperCase())}</button>`).join("")}</div>
          <div class="lx-tools"><button class="lx-tool" id="lxHint"${S.hint ? "" : " disabled"}>💡 Shkronja tjetër <small>×${S.hint}</small></button></div>
          <div class="lx-after" id="lxAfter"></div>`);
        const slots = X.qa(".lx-ls", root), tiles = X.qa(".lx-lt", root);
        let k = 0, over = false, tm = null, miss = 0;
        const place = (b) => {
          b.classList.add("used"); b.disabled = true;
          const s = slots[k]; s.textContent = letters[k].toUpperCase(); s.classList.add("on"); k++;
          ctx.haptic(10);
          if (k >= letters.length) finish(true);
        };
        const tap = (b) => {
          if (over || b.disabled) return;
          if (b.dataset.c === letters[k]) place(b);
          else { miss++; S.combo = 0; X.setScore(S.score, 0); b.classList.remove("wrong"); void b.offsetWidth; b.classList.add("wrong"); ctx.haptic([30, 30, 50], true); }
        };
        tiles.forEach((b) => b.addEventListener("click", () => tap(b)));
        X.q("#lxHint", root).addEventListener("click", (e) => {
          if (over || !S.hint) return;
          const b = tiles.find((x) => !x.disabled && x.dataset.c === letters[k]); if (!b) return;
          S.hint--; e.currentTarget.querySelector("small").textContent = "×" + S.hint; if (!S.hint) e.currentTarget.disabled = true;
          miss++; place(b);
        });
        X.on(document, "keydown", (e) => {
          if (over || e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
          const ch = e.key.toLowerCase();
          const free = tiles.filter((x) => !x.disabled);
          const b = free.find((x) => x.dataset.c === letters[k] && (x.dataset.c === ch || fold(x.dataset.c) === ch)) || free.find((x) => x.dataset.c === ch || fold(x.dataset.c) === ch);
          if (b) tap(b);
        });
        const finish = (win) => {
          if (over) return; over = true; tm && tm.stop();
          tiles.forEach((b) => (b.disabled = true)); X.q("#lxHint", root).disabled = true;
          let pts = 0;
          if (win) {
            const left = tm ? Math.max(0, tm.left()) : 0;
            S.ok++; if (!miss) { S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo); }
            pts = Math.round((10 + letters.length * 4 + left) * (1 + Math.max(0, S.combo - 1) * 0.2));
            S.score += pts; X.setScore(S.score, S.combo);
            ctx.haptic([20, 40, 40], true); fx.flash("ok"); ding(ctx, 1);
            const q = X.q(".lx-slots", root); q.classList.add("won"); const r = q.getBoundingClientRect(); fx.burst(r.left + r.width / 2, r.top + r.height / 2, 18);
          } else {
            slots.forEach((s, i) => { if (!s.classList.contains("on")) { s.textContent = letters[i].toUpperCase(); s.classList.add("on", "no"); } });
            S.combo = 0; X.setScore(S.score, 0); ctx.haptic([60, 50, 120], true);
          }
          S.r++;
          const sn = sents.find((x) => new RegExp("(^|[^\\p{L}])" + w + "($|[^\\p{L}])", "u").test(x)) || "";
          const shown = sn.length > 220 ? sn.slice(0, 217).replace(/\s+\S*$/, "") + "…" : sn;
          const hl = esc(shown).replace(new RegExp("(^|[^\\p{L}])(" + w + ")(?=$|[^\\p{L}])", "u"), "$1<b>$2</b>");
          X.q("#lxAfter", root).innerHTML = `${shown ? `<p class="lx-versefull">${hl}</p>` : ""}<p class="lx-who ${win ? "ok" : "no"}">${win ? `+${pts}` : "Koha mbaroi"}</p>${nextBtn(S.r >= W.length, "Fjala tjetër ›")}`;
          X.q("#lxNext", root).addEventListener("click", () => { ctx.haptic(10); round(); });
        };
        tm = X.timeBar(16 + letters.length * 2, () => finish(false));
      };
      const end = () => {
        const n = W.length, st = S.ok >= n && S.maxCombo >= Math.ceil(n / 2) ? 3 : S.ok >= Math.ceil(n * 0.75) ? 2 : S.ok >= Math.ceil(n / 3) ? 1 : 0;
        X.finish({ score: S.score, st, lines: [`${S.ok} nga ${n} fjalë · kombinimi më i gjatë ${S.maxCombo}`], extra: G.today ? `<p class="lx-over-l"><a class="btn" href="#/dita/ungjilli">${ctx.icon("book")}<span>Ungjilli i ditës</span></a></p>` : "" });
      };
      round();
    }
  }

  /* =====================================================================
     10. KUJTIMET — bashko shenjtorin me ditën e kujtimit
     ===================================================================== */
  async function pickSaints(ctx, n, rich) {
    const months = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]).slice(0, n);
    const data = await Promise.all(months.map((m) => saintsOf(ctx, m)));
    const out = [];
    data.forEach((D) => {
      if (!D.list.length) return;
      const good = D.list.filter((s) => s.p.join(" ").length >= (rich || 0));
      const L = good.length >= 4 ? good : D.list;
      for (let t = 0; t < 30; t++) {
        const s = pick(L), st = stemsOf(s.name);
        if (out.some((x) => x.name === s.name || hasStem(SXS["sinaksari_" + pad2(x.m)].day[x.d] || "", st) || hasStem(D.day[s.d] || "", stemsOf(x.name)))) continue;
        out.push(s); break;
      }
    });
    return out;
  }
  async function gKujtimi(X) {
    const { ctx, esc } = X;
    X.intro(play);
    const TOTAL = 5;
    function play() {
      const S = { r: 0, score: 0, miss: 0, combo: 0, maxCombo: 0, pairs: 0, clean: 0 };
      const round = async () => {
        if (S.r >= TOTAL) return end();
        X.render(`<p class="lx-peek">Po hapet Sinaksari…</p>`);
        const items = await pickSaints(ctx, 4, 900);
        if (!X.alive()) return;
        if (items.length < 3) { X.render(`<p class="lx-empty">Teksti nuk u ngarkua.</p>`); return; }
        const L = shuffle(items.map((s, i) => ({ s, i }))), R = shuffle(items.map((s, i) => ({ s, i })));
        const root = X.render(`${X.hud({ left: `Raundi ${S.r + 1}/${TOTAL}`, mid: `<span id="lxPr">0</span>/${items.length} çifte`, score: S.score, combo: S.combo })}
          <p class="lx-peek">Prek shenjtorin, pastaj ditën e kujtimit</p>
          <div class="lx-match">
            <div class="lx-mcol">${L.map((x, j) => `<button class="lx-mt" style="--i:${j}" data-side="a" data-k="${x.i}">${esc(x.s.name)}</button>`).join("")}</div>
            <div class="lx-mcol">${R.map((x, j) => `<button class="lx-mt lx-md" style="--i:${j + 4}" data-side="b" data-k="${x.i}"><b>${x.s.d}</b><small>${MU[x.s.m - 1]}</small></button>`).join("")}</div>
          </div>
          <div class="lx-after" id="lxAfter"></div>`);
        const bs = X.qa(".lx-mt", root), t0 = Date.now();
        let sel = null, found = 0, miss = 0, lock = false;
        bs.forEach((b) => b.addEventListener("click", () => {
          if (lock || b.classList.contains("done")) return;
          if (!sel || sel.dataset.side === b.dataset.side) { sel && sel.classList.remove("sel"); sel = sel === b ? null : b; sel && sel.classList.add("sel"); ctx.haptic(6); return; }
          const a = sel; sel = null; a.classList.remove("sel");
          if (a.dataset.k === b.dataset.k) {
            found++; S.pairs++; S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
            const pts = Math.round(25 * (1 + (S.combo - 1) * 0.2)); S.score += pts; X.setScore(S.score, S.combo);
            [a, b].forEach((e) => { e.classList.add("done"); e.style.setProperty("--pc", `var(--lx-p${found})`); });
            ctx.haptic([18, 30, 30], true); fx.float(b, "+" + pts);
            const r = b.getBoundingClientRect(); fx.burst(r.left + r.width / 2, r.top + r.height / 2, 10);
            X.q("#lxPr", root).textContent = found;
            if (found >= items.length) done();
          } else {
            miss++; S.miss++; S.combo = 0; X.setScore(S.score, 0); lock = true;
            [a, b].forEach((e) => { e.classList.remove("wrong"); void e.offsetWidth; e.classList.add("wrong"); });
            ctx.haptic([50, 40, 90], true); fx.flash("bad");
            X.later(() => { lock = false; [a, b].forEach((e) => e.classList.remove("wrong")); }, 450);
          }
        }));
        const done = () => {
          const sec = (Date.now() - t0) / 1000, bonus = Math.max(0, Math.round(40 - sec)) + (miss ? 0 : 30);
          if (!miss) S.clean++;
          S.score += bonus; X.setScore(S.score, S.combo); S.r++;
          fx.flash("ok"); ding(ctx, 3); ctx.haptic([30, 50, 30, 50, 120], true);
          X.q("#lxAfter", root).innerHTML = `<p class="lx-who ok">${miss ? "" : "Pa gabim · "}+${bonus}</p>
            <div class="lx-links">${items.map((s) => `<a class="lx-link" href="#/sinaksari/${s.m}/${s.d}"><span>${esc(s.name)}</span><b>${s.d} ${MU[s.m - 1]}</b></a>`).join("")}</div>
            ${nextBtn(S.r >= TOTAL, "Raundi tjetër ›")}`;
          X.q("#lxNext", root).addEventListener("click", () => { ctx.haptic(10); round(); });
        };
      };
      const end = () => {
        const st = S.clean >= 4 ? 3 : S.clean >= 2 || S.miss <= 6 ? 2 : S.pairs >= 8 ? 1 : 0;
        X.finish({ score: S.score, st, lines: [`${S.pairs} çifte · ${nGab(S.miss)} · ${S.clean === 1 ? "1 raund" : S.clean + " raunde"} pa gabim`] });
      };
      round();
    }
  }

  /* =====================================================================
     11. KUSH ËSHTË SHENJTORI? — tri shenja nga jeta e tij në Sinaksar
     ===================================================================== */
  async function gShenjtori(X) {
    const { ctx, esc } = X;
    X.intro(play);
    const TOTAL = 8, PTS = [30, 20, 10];
    async function make() {
      for (let t = 0; t < 12; t++) {
        const m = 1 + rnd(12), D = await saintsOf(ctx, m);
        const rich = D.list.filter((s) => s.p.join(" ").length >= 600);
        if (rich.length < 4) continue;
        const s = pick(rich), st = stemsOf(s.name);
        // shenjat: fjali të plota nga jeta; sa më shumë emra vendesh/njerëzish e vite, aq më e qartë shenja
        const cl = sentencesOf(s.p.join(" ").replace(/(\p{L})- (\p{L})/gu, "$1$2")).map((x) => maskName(x, st))
          .filter((x) => x.length >= 50 && x.length <= 230 && x.split(" ").length >= 7 && /[.!?»”"]$/.test(x) && !/mësipërm|më poshtë|siç thamë|^(Kështu|Theksojmë|Megjithatë|Prandaj|Por|Dhe|Edhe|Pra)\b/u.test(x))
          .map((x) => ({ x, sc: (x.match(/(?<=\s)\p{Lu}\p{Ll}+/gu) || []).length + (/\b\d{3,4}\b|shekull/.test(x) ? 2 : 0) + (x.includes("▁") ? 1 : 0) }));
        if (cl.length < 3) continue;
        const best = cl.slice().sort((a, b) => b.sc - a.sc).slice(0, 3).sort((a, b) => a.sc - b.sc).map((c) => c.x);
        const others = shuffle(D.list.filter((x, k, a) => x.name !== s.name && a.findIndex((y) => y.name === x.name) === k && !stemsOf(x.name).some((q) => st.includes(q)))).slice(0, 3);
        if (others.length < 3) continue;
        return { s, clues: best, opts: shuffle([s, ...others].map((x) => x.name)) };
      }
      return null;
    }
    function play() {
      const S = { n: 0, lives: 3, score: 0, ok: 0, combo: 0, maxCombo: 0, first: 0 };
      const round = async () => {
        if (S.n >= TOTAL || S.lives <= 0) return end();
        X.render(`<p class="lx-peek">Po hapet Sinaksari…</p>`);
        const Z = await make();
        if (!X.alive()) return;
        if (!Z) { X.render(`<p class="lx-empty">Teksti nuk u ngarkua.</p>`); return; }
        let ci = 0, over = false;
        const root = X.render(`${X.hud({ left: livesH(S.lives), mid: `${S.n + 1}/${TOTAL}`, score: S.score, combo: S.combo })}
          <section class="lx-q lx-clueq"><p class="eyebrow">Sinaksari</p>
            <ol class="lx-clues">${Z.clues.map((c, i) => `<li class="lx-clue${i ? " hid" : ""}" data-c="${i}"><b>${i + 1}</b><span>${esc(c)}</span></li>`).join("")}</ol>
            <p class="lx-ask">Kush është? · <span id="lxWorth">${PTS[0]}</span> pikë</p></section>
          <div class="lx-opts">${Z.opts.map((o, i) => `<button class="lx-opt" style="--i:${i}" data-o="${esc(o)}">${esc(o)}</button>`).join("")}</div>
          <div class="lx-tools"><button class="lx-tool" id="lxMore">Shenja tjetër</button></div>
          <div class="lx-after" id="lxAfter"></div>`);
        const more = X.q("#lxMore", root);
        const reveal = () => {
          if (ci >= 2) return; ci++;
          const li = X.q(`.lx-clue[data-c="${ci}"]`, root); li.classList.remove("hid"); li.classList.add("show");
          X.q("#lxWorth", root).textContent = PTS[ci]; if (ci >= 2) more.disabled = true; ctx.haptic(8);
        };
        more.addEventListener("click", () => { if (!over) reveal(); });
        const after = (win) => {
          over = true; S.n++;
          X.qa(".lx-opt", root).forEach((b) => { b.disabled = true; if (b.dataset.o === Z.s.name) b.classList.add("right"); });
          X.qa(".lx-clue.hid", root).forEach((li) => { li.classList.remove("hid"); li.classList.add("show"); });
          more.disabled = true;
          X.q("#lxAfter", root).innerHTML = `<p class="lx-who ${win ? "ok" : "no"}"><b>${esc(Z.s.name)}</b><small>${Z.s.d} ${MU[Z.s.m - 1]}</small></p>
            <a class="btn" href="#/sinaksari/${Z.s.m}/${Z.s.d}">${ctx.icon("book")}<span>Sinaksari</span></a>${nextBtn(S.n >= TOTAL || S.lives <= 0, "Tjetri ›")}`;
          X.q("#lxNext", root).addEventListener("click", () => { ctx.haptic(10); round(); });
        };
        X.qa(".lx-opt", root).forEach((b) => b.addEventListener("click", () => {
          if (over || b.disabled) return;
          if (b.dataset.o === Z.s.name) {
            S.ok++; S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo); if (ci === 0) S.first++;
            const pts = Math.round(PTS[ci] * (1 + (S.combo - 1) * 0.25)); S.score += pts; X.setScore(S.score, S.combo);
            ctx.haptic([20, 40, 40], true); fx.flash("ok"); ding(ctx, 2);
            const r = b.getBoundingClientRect(); fx.burst(r.left + r.width / 2, r.top + r.height / 2); fx.float(b, "+" + pts);
            X.q(".lx-q", root).classList.add("won");
            after(true);
          } else {
            b.classList.add("wrong"); b.disabled = true; S.combo = 0; S.lives--; X.setScore(S.score, 0);
            ctx.haptic([50, 40, 90], true); fx.flash("bad");
            X.q(".lx-lives", root).outerHTML = livesH(S.lives);
            if (S.lives <= 0 || X.qa(".lx-opt:not(:disabled)", root).length <= 1) after(false); else reveal();
          }
        }));
      };
      const end = () => {
        const st = S.ok >= 7 && S.first >= 3 ? 3 : S.ok >= 5 ? 2 : S.ok >= 2 ? 1 : 0;
        X.finish({ score: S.score, st, lines: [`${S.ok} nga ${S.n} shenjtorë · ${S.first} me shenjën e parë`] });
      };
      round();
    }
  }

  /* =====================================================================
     12. KUJTESA E IKONAVE — çiftet e ikonave të njëjta
     ===================================================================== */
  async function gIkonat(X) {
    const { ctx } = X;
    const pool = [...new Set(ICON_FALLBACK.concat(ctx.icons || []))];
    X.intro(play);
    const LV = [6, 8, 10];
    const loadImg = (src) => new Promise((res) => { const im = new Image(); im.decoding = "async"; im.onload = () => res(src); im.onerror = () => res(null); im.src = src; });
    function play() {
      const S = { lv: 0, score: 0, st: [], miss: 0, moves: 0 };
      const level = async () => {
        if (S.lv >= LV.length) return end();
        const n = LV[S.lv];
        X.render(`<p class="lx-peek">Po vijnë ikonat…</p>`);
        const pics = [];
        for (const src of shuffle(pool.slice())) { if (pics.length >= n) break; const ok = await loadImg(src); if (!X.alive()) return; if (ok) pics.push(ok); }
        if (pics.length < n) { X.render(`<p class="lx-empty">Ikonat nuk u ngarkuan.</p>`); return; }
        const cards = shuffle(pics.flatMap((src, id) => [{ id, src }, { id, src }]));
        const root = X.render(`${X.hud({ left: `Niveli ${S.lv + 1}/${LV.length}`, mid: `<span id="lxMv">0</span> lëvizje`, score: S.score })}
          <p class="lx-peek" id="lxPeek">Kujto vendet…</p>
          <div class="lx-mgrid cols-4 lx-igrid">${cards.map((c, i) => `<div class="lx-mc peek" role="button" tabindex="0" style="--i:${i}" data-i="${i}" aria-label="Kartë"><span class="lx-cf lx-back">✠</span><span class="lx-cf lx-front lx-icf"><img src="${c.src}" alt="" draggable="false"></span></div>`).join("")}</div>
          <div class="lx-after" id="lxAfter"></div>`);
        const els = X.qa(".lx-mc", root);
        let first = null, lock = true, moves = 0, miss = 0, found = 0, tStart = 0;
        const peek = 1400 + n * 160;
        X.later(() => { els.forEach((e) => e.classList.remove("peek")); X.q("#lxPeek", root).textContent = "Gjej çiftet"; lock = false; tStart = Date.now(); }, peek);
        const flipCard = (el) => {
          if (lock || el.classList.contains("open") || el.classList.contains("done")) return;
          el.classList.add("open"); ctx.haptic(8);
          if (!first) { first = el; return; }
          moves++; S.moves++; X.q("#lxMv", root).textContent = moves;
          const a = first; first = null;
          if (cards[+a.dataset.i].id === cards[+el.dataset.i].id) {
            found++; [a, el].forEach((e) => { e.classList.remove("open"); e.classList.add("done"); });
            ctx.haptic([20, 30, 40], true);
            const r = el.getBoundingClientRect(); fx.burst(r.left + r.width / 2, r.top + r.height / 2, 12);
            if (found >= n) done();
          } else {
            miss++; S.miss++; lock = true;
            X.later(() => { a.classList.add("bad"); el.classList.add("bad"); }, 380);
            X.later(() => { [a, el].forEach((e) => e.classList.remove("open", "bad")); lock = false; }, 1000);
          }
        };
        els.forEach((el) => {
          el.addEventListener("click", () => flipCard(el));
          el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flipCard(el); } });
        });
        const done = () => {
          const sec = Math.max(0, (Date.now() - tStart) / 1000);
          const pts = Math.max(20, n * 40 - miss * 6 + Math.max(0, Math.round(n * 6 - sec)));
          const st = miss <= Math.floor(n / 3) ? 3 : miss <= n ? 2 : 1; S.st.push(st);
          S.score += pts; X.setScore(S.score); S.lv++;
          ctx.haptic([30, 50, 30, 50, 120], true); fx.flash("ok"); ding(ctx, 3); fx.burst(innerWidth / 2, innerHeight * 0.45, 24);
          X.q("#lxAfter", root).innerHTML = `<p class="lx-who ok">+${pts} · <span class="lx-st">${stars(st)}</span></p>${nextBtn(S.lv >= LV.length, "Niveli tjetër ›")}`;
          X.q("#lxNext", root).addEventListener("click", () => { ctx.haptic(10); level(); });
        };
      };
      const end = () => {
        const avg = S.st.reduce((a, b) => a + b, 0) / Math.max(1, S.st.length);
        X.finish({ score: S.score, st: Math.round(avg), lines: [`${S.moves} lëvizje · ${nGab(S.miss)}`] });
      };
      level();
    }
  }

  /* =====================================================================
     13. RADHA E TË KREMTEVE — tërhiq të kremtet sipas datës
     ===================================================================== */
  async function gFestat(X) {
    const { ctx, esc } = X;
    const all = feastsAhead(ctx, 366);
    if (all.length < 8) { X.render(`<p class="lx-empty">Kalendari nuk u ngarkua.</p>`); return; }
    X.intro(play);
    const NS = [4, 5, 5, 6, 6];
    function play() {
      const S = { r: 0, score: 0, perfect: 0, good: 0, tot: 0 };
      const round = () => {
        if (S.r >= NS.length) return end();
        const n = NS[S.r], sorted = shuffle(all.slice()).slice(0, n).sort((a, b) => a.d - b.d);
        let order; for (let t = 0; t < 20; t++) { order = shuffle(sorted.map((_, i) => i)); if (order.some((x, i) => x !== i)) break; }
        const root = X.render(`${X.hud({ left: `Radha ${S.r + 1}/${NS.length}`, mid: `${n} të kremte`, score: S.score })}
          <p class="lx-peek">Nga më e afërta te më e largëta</p>
          <ol class="lx-dl" id="lxDl">${order.map((i) => `<li class="lx-di" data-i="${i}"><span class="lx-grip" aria-hidden="true"></span><span class="lx-dn">${esc(sorted[i].name)}</span><b class="lx-dd"></b></li>`).join("")}</ol>
          <div class="lx-tools"><button class="btn primary" id="lxChk">Kontrollo</button></div>
          <div class="lx-after" id="lxAfter"></div>`);
        const list = X.q("#lxDl", root);
        let drag = null, sel = null, tries = 0, over = false;
        const kids = () => [...list.children];
        const clearSel = () => { sel && sel.classList.remove("sel"); sel = null; };
        const unmark = () => kids().forEach((li) => { li.classList.remove("ok", "no", "shk"); li.querySelector(".lx-dd").textContent = ""; });
        list.addEventListener("pointerdown", (e) => {
          const li = e.target.closest(".lx-di"); if (!li || over) return;
          const els = kids(), rects = els.map((x) => x.getBoundingClientRect());
          drag = { li, els, idx: els.indexOf(li), rects, y0: e.clientY, to: els.indexOf(li), moved: false };
          try { list.setPointerCapture(e.pointerId); } catch (er) { /* */ }
        });
        list.addEventListener("pointermove", (e) => {
          if (!drag) return;
          const dy = e.clientY - drag.y0;
          if (!drag.moved && Math.abs(dy) < 7) return;
          if (!drag.moved) { drag.moved = true; drag.li.classList.add("drag"); clearSel(); unmark(); ctx.haptic(6); }
          drag.li.style.transform = `translateY(${dy}px) scale(1.03)`;
          const me = drag.rects[drag.idx], c = me.top + me.height / 2 + dy;
          let to = 0; drag.rects.forEach((r, i) => { if (i !== drag.idx && c > r.top + r.height / 2) to++; });
          if (to !== drag.to) { drag.to = to; ctx.haptic(4); }
          const gapPx = drag.rects.length > 1 ? drag.rects[1].top - drag.rects[0].bottom : 8, h = me.height + gapPx;
          drag.els.forEach((x, i) => { if (x === drag.li) return; const s = drag.idx < i && i <= to ? -h : to <= i && i < drag.idx ? h : 0; x.style.transform = s ? `translateY(${s}px)` : ""; });
        });
        const release = () => {
          if (!drag) return;
          const D = drag; drag = null;
          if (!D.moved) {   // prekje: zgjidh / ndërro vendet
            if (!sel) { sel = D.li; sel.classList.add("sel"); ctx.haptic(6); return; }
            if (sel === D.li) { clearSel(); return; }
            const a = sel, b = D.li; clearSel(); unmark();
            flip(kids(), () => { const arr = kids(), ia = arr.indexOf(a), ib = arr.indexOf(b); arr[ia] = b; arr[ib] = a; list.append(...arr); });
            ctx.haptic(10); return;
          }
          const vis = D.li.getBoundingClientRect().top;
          D.els.forEach((x) => { x.style.transition = "none"; x.style.transform = ""; });
          const arr = D.els.filter((x) => x !== D.li); arr.splice(D.to, 0, D.li); list.append(...arr);
          D.li.classList.remove("drag");
          const now = D.li.getBoundingClientRect().top;
          D.li.style.transform = `translateY(${vis - now}px)`; void D.li.offsetWidth;
          requestAnimationFrame(() => { D.els.forEach((x) => (x.style.transition = "")); D.li.style.transform = ""; });
          ctx.haptic(8);
        };
        list.addEventListener("pointerup", release);
        list.addEventListener("pointercancel", release);
        X.q("#lxChk", root).addEventListener("click", () => {
          if (over) return; clearSel(); tries++;
          const els = kids(); let ok = 0;
          els.forEach((li, pos) => {
            const right = +li.dataset.i === pos; li.classList.toggle("ok", right); li.classList.toggle("no", !right);
            if (right) { ok++; li.querySelector(".lx-dd").textContent = fmtD(sorted[pos].d); }
          });
          if (ok === n) return fin(true, ok);
          ctx.haptic([50, 40, 90], true); fx.flash("bad");
          els.filter((li) => li.classList.contains("no")).forEach((li) => { li.classList.remove("shk"); void li.offsetWidth; li.classList.add("shk"); });
          if (tries >= 2) X.later(() => fin(false, ok), 700);
          else X.q("#lxAfter", root).innerHTML = `<p class="lx-who no">${ok} nga ${n} në vend · edhe një provë</p>`;
        });
        const fin = (win, ok) => {
          over = true; S.r++; S.tot += n; S.good += ok;
          const pts = win ? Math.round(n * 15 * (1 + (S.r - 1) * 0.3) + (tries === 1 ? 25 : 0)) : ok * 8;
          if (win && tries === 1) S.perfect++;
          S.score += pts; X.setScore(S.score);
          X.q("#lxChk", root).disabled = true;
          if (win) { ctx.haptic([30, 50, 30, 50, 120], true); fx.flash("ok"); ding(ctx, 3); const r = list.getBoundingClientRect(); fx.burst(r.left + r.width / 2, r.top + r.height / 2, 22); }
          else flip(kids(), () => { const arr = kids().sort((a, b) => a.dataset.i - b.dataset.i); arr.forEach((li, pos) => { li.classList.remove("no", "shk"); li.classList.add("ok"); li.querySelector(".lx-dd").textContent = fmtD(sorted[pos].d); }); list.append(...arr); });
          X.q("#lxAfter", root).innerHTML = `<p class="lx-who ${win ? "ok" : "no"}">${win ? "Radha e saktë" : "Kjo është radha"} · +${pts}</p>${nextBtn(S.r >= NS.length, "Radha tjetër ›")}`;
          X.q("#lxNext", root).addEventListener("click", () => { ctx.haptic(10); round(); });
        };
      };
      const end = () => {
        const st = S.perfect >= 4 ? 3 : S.perfect >= 2 || S.good / Math.max(1, S.tot) >= 0.75 ? 2 : S.good / Math.max(1, S.tot) >= 0.4 ? 1 : 0;
        X.finish({ score: S.score, st, lines: [`${S.perfect} radhë të sakta me provën e parë · ${S.good} nga ${S.tot} në vend`] });
      };
      round();
    }
  }

  /* =====================================================================
     14. E VËRTETË APO JO? — datat e vitit kishtar, 60 sekonda
     ===================================================================== */
  async function tfDeck(ctx) {
    const out = [], F = feastsAhead(ctx, 366);
    F.forEach((f) => {
      const yes = Math.random() < 0.5; let d = new Date(f.d);
      if (!yes) {
        const sh = pick([-30, -14, -7, -3, -2, -1, 1, 2, 3, 7, 14, 30]);
        d = new Date(f.d.getFullYear(), f.d.getMonth(), f.d.getDate() + sh);
      }
      out.push({ k: "E kremtja", a: f.name, mid: "më", b: fmtD(d, true), ok: yes, fact: `${f.name} · ${fmtD(f.d, true)}` });
    });
    // radha brenda të njëjtit vit kalendarik (pa paqartësinë e vitit që rrotullohet)
    for (let t = 0, n = 0; t < 60 && n < 14 && F.length > 3; t++) {
      const [A, B] = shuffle(F.slice()).slice(0, 2);
      if (A.d.getFullYear() !== B.d.getFullYear()) continue;
      n++;
      out.push({ k: `Viti ${A.d.getFullYear()}`, a: A.name, mid: "vjen më herët se", b: B.name, ok: A.d < B.d, fact: `${A.name} · ${fmtD(A.d)} · ${B.name} · ${fmtD(B.d)}` });
    }
    const months = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]).slice(0, 3);
    const SD = await Promise.all(months.map((m) => saintsOf(ctx, m)));
    const sa = SD.flatMap((D) => shuffle(D.list.slice()).slice(0, 8));
    sa.forEach((s) => {
      let yes = Math.random() < 0.5, m = s.m, d = s.d;
      if (!yes) {
        const o = pick(sa), st = stemsOf(s.name), D = SXS["sinaksari_" + pad2(o.m)];
        if (o === s || (o.m === s.m && o.d === s.d) || hasStem(D.day[o.d] || "", st)) yes = true; else { m = o.m; d = o.d; }
      }
      out.push({ k: "Kujtimi", a: s.name, mid: "më", b: `${d} ${MU[m - 1]}`, ok: yes, fact: `${s.name} · ${s.d} ${MU[s.m - 1]}` });
    });
    return shuffle(out);
  }
  async function gVertete(X) {
    const { ctx, esc } = X;
    X.intro(play);
    const SECS = 60;
    function play() {
      const S = { score: 0, ok: 0, bad: 0, combo: 0, maxCombo: 0 };
      (async () => {
        X.render(`<p class="lx-peek">Po hapet kalendari…</p>`);
        const deck = await tfDeck(ctx);
        if (!X.alive()) return;
        if (deck.length < 10) { X.render(`<p class="lx-empty">Kalendari nuk u ngarkua.</p>`); return; }
        const root = X.render(`${X.hud({ left: `⏱ <b id="lxSec">${SECS}</b>`, mid: `<span id="lxOk">0</span> të sakta`, score: S.score })}
          <div class="lx-time"><i id="lxBar2" class="lx-bar2"></i></div>
          <div class="lx-tf" id="lxTf"></div>
          <p class="lx-fact" id="lxFact">&nbsp;</p>
          <div class="lx-tfb"><button class="lx-no" id="lxNo" aria-label="Jo">✕<small>Jo</small></button><button class="lx-yes" id="lxYes" aria-label="Po">✓<small>Po</small></button></div>`);
        const box = X.q("#lxTf", root), bar = X.q("#lxBar2", root), secEl = X.q("#lxSec", root), factEl = X.q("#lxFact", root);
        let i = 0, endAt = Date.now() + SECS * 1000, over = false, top = null;
        const card = (st, back) => { const c = document.createElement("div"); c.className = "lx-tfc" + (back ? " back" : ""); c.innerHTML = `<span class="lx-tf-ok">Po</span><span class="lx-tf-no">Jo</span><p class="lx-tf-k">${esc(st.k)}</p><h3>${esc(st.a)}</h3><p class="lx-tf-mid">${esc(st.mid)}</p><p class="lx-tf-b">${esc(st.b)}</p>`; c.__st = st; return c; };
        const nextSt = () => { if (i >= deck.length) { i = 0; shuffle(deck); } return deck[i++]; };
        const stack = () => {
          if (!top) { top = card(nextSt()); box.appendChild(top); }
          box.insertBefore(card(nextSt(), true), top);
        };
        const tick = X.every(() => {
          const left = Math.max(0, endAt - Date.now());
          bar.style.transform = `scaleX(${left / (SECS * 1000)})`; bar.classList.toggle("hurry", left < 10000);
          secEl.textContent = Math.ceil(left / 1000);
          if (left <= 0 && !over) { over = true; clearInterval(tick); X.later(end, 400); }
        }, 100);
        const answer = (yes) => {
          if (over || !top) return;
          const c = top, st = c.__st, right = yes === st.ok;
          top = null;
          c.style.transition = "transform .36s cubic-bezier(.3,.7,.3,1), opacity .36s"; c.style.transform = `translate(${yes ? 130 : -130}vw, -20px) rotate(${yes ? 24 : -24}deg)`; c.style.opacity = "0";
          X.later(() => c.remove(), 380);
          if (right) {
            S.ok++; S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
            const pts = 10 * Math.min(5, 1 + Math.floor(S.combo / 3)); S.score += pts; X.setScore(S.score, S.combo);
            ctx.haptic(14); fx.float(box, "+" + pts); factEl.textContent = " "; factEl.className = "lx-fact";
          } else {
            S.bad++; S.combo = 0; X.setScore(S.score, 0); endAt -= 5000;
            ctx.haptic([50, 40, 90], true); fx.flash("bad"); fx.float(box, "−5″", "bad");
            factEl.textContent = st.fact; factEl.className = "lx-fact show";
          }
          X.q("#lxOk", root).textContent = S.ok;
          const nx = box.querySelector(".lx-tfc.back");
          if (nx) { nx.classList.remove("back"); top = nx; }
          stack();
        };
        // rrëshqitja
        box.addEventListener("pointerdown", (e) => {
          if (!top || over || !e.target.closest(".lx-tfc") || e.target.closest(".lx-tfc") !== top) return;
          const c = top, x0 = e.clientX; let dx = 0;
          try { box.setPointerCapture(e.pointerId); } catch (er) { /* */ }
          c.style.transition = "none";
          const mv = (ev) => { dx = ev.clientX - x0; c.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; c.style.setProperty("--y", Math.max(0, Math.min(1, dx / 90))); c.style.setProperty("--n", Math.max(0, Math.min(1, -dx / 90))); };
          const up = () => {
            box.removeEventListener("pointermove", mv); box.removeEventListener("pointerup", up); box.removeEventListener("pointercancel", up);
            if (Math.abs(dx) > 80) answer(dx > 0);
            else { c.style.transition = "transform .3s cubic-bezier(.34,1.56,.64,1)"; c.style.transform = ""; c.style.setProperty("--y", 0); c.style.setProperty("--n", 0); }
          };
          box.addEventListener("pointermove", mv); box.addEventListener("pointerup", up); box.addEventListener("pointercancel", up);
        });
        X.q("#lxYes", root).addEventListener("click", () => answer(true));
        X.q("#lxNo", root).addEventListener("click", () => answer(false));
        X.on(document, "keydown", (e) => { if (e.key === "ArrowRight") answer(true); else if (e.key === "ArrowLeft") answer(false); });
        stack();
      })();
      const end = () => {
        const st = S.ok >= 20 && S.bad <= 3 ? 3 : S.ok >= 12 ? 2 : S.ok >= 6 ? 1 : 0;
        X.finish({ score: S.score, st, lines: [`${S.ok} të sakta · ${nGab(S.bad)} · kombinimi më i gjatë ${S.maxCombo}`] });
      };
    }
  }

  /* =====================================================================
     15. CILA NUK PËRKET? — tri të kremte të një grupi, një e huaj
     ===================================================================== */
  const CAT = { z: "E kremte e Zotit", h: "E kremte e Hyjlindëses", t: "Triodi", p: "Pentikostari" };
  async function gHuaja(X) {
    const { ctx, esc } = X;
    const groups = {};
    feastsAhead(ctx).forEach((f) => { if (CAT[f.c]) (groups[f.c] = groups[f.c] || []).push(f.name); });
    const big = Object.keys(groups).filter((k) => groups[k].length >= 3);
    if (big.length < 2) { X.render(`<p class="lx-empty">Kalendari nuk u ngarkua.</p>`); return; }
    X.intro(play);
    const TOTAL = 8;
    function play() {
      const S = { n: 0, lives: 3, score: 0, ok: 0, combo: 0, maxCombo: 0 };
      const round = () => {
        if (S.n >= TOTAL || S.lives <= 0) return end();
        const A = pick(big), B = pick(Object.keys(groups).filter((k) => k !== A));
        const tiles = shuffle([...shuffle(groups[A].slice()).slice(0, 3).map((t) => ({ t, c: A })), { t: pick(groups[B]), c: B, odd: 1 }]);
        const root = X.render(`${X.hud({ left: livesH(S.lives), mid: `${S.n + 1}/${TOTAL}`, score: S.score, combo: S.combo })}
          <div class="lx-time"><i id="lxBar"></i></div>
          <p class="lx-peek">Cila nuk përket?</p>
          <div class="lx-odd">${tiles.map((x, i) => `<button class="lx-oc" style="--i:${i}" data-i="${i}"><span>${esc(x.t)}</span><small class="lx-cat">${esc(CAT[x.c])}</small></button>`).join("")}</div>
          <div class="lx-after" id="lxAfter"></div>`);
        let over = false, tm = null;
        const bs = X.qa(".lx-oc", root);
        const fin = (b) => {
          if (over) return; over = true; tm && tm.stop(); S.n++;
          const win = !!(b && tiles[+b.dataset.i].odd); let pts = 0;
          bs.forEach((x, i) => { x.disabled = true; x.classList.add("shown"); if (tiles[i].odd) x.classList.add("right"); });
          if (win) {
            const left = tm ? Math.max(0, tm.left()) : 0;
            S.ok++; S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
            pts = Math.round((20 + left * 2) * (1 + (S.combo - 1) * 0.2)); S.score += pts; X.setScore(S.score, S.combo);
            ctx.haptic([20, 40, 40], true); fx.flash("ok"); ding(ctx, 1);
            const r = b.getBoundingClientRect(); fx.burst(r.left + r.width / 2, r.top + r.height / 2); fx.float(b, "+" + pts);
          } else {
            if (b) b.classList.add("wrong");
            S.combo = 0; S.lives--; X.setScore(S.score, 0); ctx.haptic([50, 40, 90], true); fx.flash("bad");
            X.q(".lx-lives", root).outerHTML = livesH(S.lives);
          }
          X.q("#lxAfter", root).innerHTML = `<p class="lx-who ${win ? "ok" : "no"}">${win ? `Saktë · +${pts}` : b ? "Gabim" : "Koha mbaroi"}</p>${nextBtn(S.n >= TOTAL || S.lives <= 0)}`;
          X.q("#lxNext", root).addEventListener("click", () => { ctx.haptic(10); round(); });
        };
        bs.forEach((b) => b.addEventListener("click", () => fin(b)));
        tm = X.timeBar(15, () => fin(null));
      };
      const end = () => {
        const st = S.ok >= 7 ? 3 : S.ok >= 5 ? 2 : S.ok >= 3 ? 1 : 0;
        X.finish({ score: S.score, st, lines: [`${S.ok} nga ${S.n} të sakta · kombinimi më i gjatë ${S.maxCombo}`] });
      };
      round();
    }
  }

  const GAMES = { kush: gKush, kandilet: gKandilet, ciftet: gCiftet, vija: gVija, kerko: gKerko,
    fjalet: gFjalet, librat: gLibrat, shkruaj: gShkruaj, ungjilli: gUngjilli, kujtimi: gKujtimi,
    shenjtori: gShenjtori, ikonat: gIkonat, festat: gFestat, vertete: gVertete, huaja: gHuaja };

  // kartat për ekranin kryesor (rrjeti i modeve): <button data-game="key">
  // keys (opsionale): vetëm lojërat e një nënkategorie (Psalmi, Etërit dhe Shenjtorët…)
  function cards(store, keys) {
    const all = (store && store.get(DBK, {})) || {};
    return `<div class="qz-modes lx-new">${LIST.filter((g) => !keys || keys.includes(g.key)).map((g, i) => {
      const r = all[g.key] || {};
      return `<button class="qz-mode2 glass lx-tile" data-game="${g.key}" style="--i:${i}"><span class="qz-m-e">${g.emoji}</span><b>${g.title}</b><small>${g.desc}</small><em>🏆 ${r.best || 0}</em>${r.stars ? `<span class="lx-tile-st">${stars(r.stars)}</span>` : ""}<span class="lx-new-tag">Re</span></button>`;
    }).join("")}</div>`;
  }

  window.FSGames = {
    list: LIST.map((g) => ({ key: g.key, title: g.title, emoji: g.emoji, desc: g.desc })),
    has: (k) => !!BY[k],
    open,
    cards,
    fx,
  };
})();
