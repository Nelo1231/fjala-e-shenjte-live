/* Urtësia — asistentja e aplikacionit (vetëm me tekst; pa mikrofon, pa zë).
   Bërthama lokale (pa internet): kupton kërkesat e zakonshme dhe vepron vetëm me veprimet e verifikuara të FSAgent.
   Bisedat e thella dhe veprimet e lira: shërbimi online i Urtësisë (Cloudflare, Gemini falas), vetëm me pëlqimin e përdoruesit.
   Etërit kërkohen brenda telefonit; shërbimit i dërgohen vetëm pjesët e gjetura. Çdo veprim e kryen aplikacioni vetë.
   Gjithçka personale ruhet në pajisje, veç e veç për çdo profil. */
(() => {
  "use strict";
  const D = document, R = D.documentElement;
  const A = () => window.FSAgent;
  const $ = (s, r = D) => r.querySelector(s);
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const f1 = (n) => Math.round(n * 10) / 10;
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const N = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  const ls = {
    get(k, d) { try { const v = localStorage.getItem("fs.urt." + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("fs.urt." + k, JSON.stringify(v)); } catch (e) { /* */ } },
    del(k) { try { localStorage.removeItem("fs.urt." + k); } catch (e) { /* */ } },
  };
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches || R.classList.contains("fx-reduce");

  /* ------------------------------------------------------------------ profili dhe cilësimet */
  let pid = "p1", pname = "";
  const K = (k) => pid + "." + k;
  const DEF = { on: true, show: true, mem: true, hist: true, greet: true, follow: true, suggest: true, remind: true, qFrom: 22, qTo: 7, local: true, online: false };
  const S = () => Object.assign({}, DEF, ls.get(K("set"), {}));
  const setS = (p) => ls.set(K("set"), Object.assign(S(), p));
  // adresa publike e shërbimit të Urtësisë (Cloudflare Worker); pronari mund ta zëvendësojë me serverin e vet
  const PUBLIC_URL = "https://urtesia.minuelkaso.workers.dev";
  const srv = () => { const o = ls.get("server", { url: "", key: "" }); return o && o.url ? o : { url: PUBLIC_URL, key: "", pub: true }; };
  const APP_ID = "fjala-e-shenjte/4.0.0";
  const quiet = () => { const h = new Date().getHours(), s = S(); return s.qFrom > s.qTo ? h >= s.qFrom || h < s.qTo : h >= s.qFrom && h < s.qTo; };
  const CALM = /^#\/(lutja|rrefimi|shqyrtimi|komboskini|kinema|kungimi|kungata|frymemarrja|psaltiri|ungjilli|apostulli|dita|sherbesa|akathisti|kendi-lutjes|kisha-lutjet|maksim|dorotheu|jerontikoni|liturgjia|pasdarka|sherbesa-dites|mujoret|tipikoja|zbritesoret|profecite|bibla|dhiata|lexo-libri|libri)/;
  const PRIVATE = /^#\/(rrefimi|shqyrtimi|shenime|autori|pelqyerat)/;
  const route = () => (A() ? A().route() : location.hash || "#/");

  /* ------------------------------------------------------------------ kujtesa (vetëm ajo që përdoruesi lejon) */
  const Mem = {
    all: () => ls.get(K("mem"), []),
    add(x, kind, extra) { if (!S().mem) return null; const m = Object.assign({ id: "m" + Date.now().toString(36), x: String(x).slice(0, 400), kind: kind || "fakt", ts: Date.now() }, extra || {}); const L = Mem.all(); L.push(m); ls.set(K("mem"), L.slice(-200)); return m; },
    del(id) { ls.set(K("mem"), Mem.all().filter((m) => m.id !== id)); },
    upd(id, p) { ls.set(K("mem"), Mem.all().map((m) => (m.id === id ? Object.assign(m, p) : m))); },
    relevant(q, n) {
      const t = N(q).split(" ").filter((w) => w.length > 3);
      return Mem.all().filter((m) => m.kind !== "kujtese-e-kryer").map((m) => ({ m, s: t.reduce((a, w) => a + (N(m.x).includes(w.slice(0, 5)) ? 1 : 0), 0) + (Date.now() - m.ts < 864e5 * 7 ? 0.3 : 0) }))
        .filter((o) => o.s > 0.2).sort((a, b) => b.s - a.s).slice(0, n || 6).map((o) => o.m.x);
    },
  };
  const Conv = {
    list: () => ls.get(K("conv"), []),
    save(c) { if (!S().hist || c.temp) return; const L = Conv.list().filter((x) => x.id !== c.id); L.unshift({ id: c.id, t: c.t, title: c.title, msgs: c.msgs.slice(-80) }); ls.set(K("conv"), L.slice(0, 40)); },
    del(id) { ls.set(K("conv"), Conv.list().filter((x) => x.id !== id)); },
    clear() { ls.del(K("conv")); },
  };
  // njerëzit e afërt: vetëm ata që përdoruesi kërkon t'i ruajë; datat MM-DD
  const MD = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
  const People = {
    all: () => ls.get(K("people"), []),
    find: (n) => { const k = N(n); return People.all().filter((x) => N(x.emri) === k || N(x.emri).startsWith(k) || k.startsWith(N(x.emri))); },
    put(o) {
      const L = People.all(), k = N(o.emri); let x = L.find((y) => N(y.emri) === k);
      if (!x) { x = { id: "p" + Date.now().toString(36), emri: String(o.emri).trim().slice(0, 60), ts: Date.now() }; L.push(x); }
      ["lidhja", "shenim"].forEach((f) => { if (o[f]) x[f] = String(o[f]).slice(0, 120); });
      ["ditelindja", "dita_emrit"].forEach((f) => { if (o[f] && MD.test(o[f])) x[f] = o[f]; });
      ls.set(K("people"), L.slice(-300)); return x;
    },
    del(id) { ls.set(K("people"), People.all().filter((x) => x.id !== id)); },
  };
  const mdTxt = (md) => { const [m, d] = md.split("-"); return `${+d} ${["janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor"][+m - 1]}`; };
  // historiku i leximit (për «vazhdo librin»): vetëm rrugë leximi publike, pa faqet private
  const READ = /^#\/(maksim-[a-z-]+|dorotheu|jerontikoni|sherbesa|akathisti|liturgjia|pasdarka|kungata|zbritesoret|profecite|ungjilli|apostulli|dhiata|psaltiri|kendi-lutjes|kisha-lutjet|noli|bibla|dhiata-re|veprat|biblioteka|libri|kanonet)\//;
  function trackRead() {
    const h = route();
    const sc = $(".pane-main") || $("main");
    const save = () => {
      if (!READ.test(h)) return;
      const title = ($(".reading-title") || $(".pane-main h2") || $(".pane-list h1") || {}).textContent || "";
      const L = ls.get(K("read"), []).filter((x) => x.h !== h);
      L.unshift({ h, title: title.trim().slice(0, 90), top: sc ? sc.scrollTop : 0, ts: Date.now() });
      ls.set(K("read"), L.slice(0, 30));
    };
    save();
    if (sc && READ.test(h)) { let t = 0; sc.addEventListener("scroll", function on() { if (route() !== h) { sc.removeEventListener("scroll", on); return; } clearTimeout(t); t = setTimeout(save, 500); }, { passive: true }); }
  }

  /* ------------------------------------------------------------------ harta e aplikacionit (regjistri) */
  const Reg = {
    items: [], ready: null,
    add(map, route, title, kind, extra) {
      title = String(title || "").replace(/\s+/g, " ").trim();
      if (!route || !title || title.length > 90 || map.has(route)) return;
      if (PRIVATE.test(route) && route !== "#/pelqyerat") return;
      map.set(route, Object.assign({ route, title, kind: kind || "faqe", n: N(title) }, extra || {}));
    },
    build() {
      if (Reg.ready) return Reg.ready;
      return (Reg.ready = (async () => {
        const m = new Map(), ag = A();
        [["#/lexo", "Lexo"], ["#/shpirti", "Shpirti"], ["#/", "Kreu"], ["#/kisha", "Kisha"], ["#/pelqyerat", "Të miat"], ["#/kalendari", "Kalendari Kishtar"], ["#/cilesimet", "Cilësimet"]]
          .forEach(([r, t]) => Reg.add(m, r, t, "seksion"));
        try { Object.values(ag.groups()).forEach(([gt, L]) => { L.forEach((x) => Reg.add(m, "#/" + x[0], x[2], "faqe", { group: gt, desc: x[3] || "" })); }); } catch (e) { /* */ }
        try { ag.books().forEach((b) => Reg.add(m, "#/" + b.key, b.title, "libër", { file: b.file })); } catch (e) { /* */ }
        ls.get("reg", []).forEach((x) => Reg.add(m, x.r, x.t, x.k || "faqe"));
        Reg.items = [...m.values()];
        // brendia: lutjet/shërbesat e Këndit të Lutjes dhe kapitujt e librave (vetëm titujt)
        (async () => {
          try { const K2 = await ag.load("kendi_lutjes"); ((K2 && K2.items) || []).forEach((x) => Reg.add(m, "#/kendi-lutjes/" + encodeURIComponent(x.slug), x.t, "lutje", { desc: x.sub || "" })); } catch (e) { /* */ }
          for (const b of ag.books()) {
            if (!/^(sherbesa|akathisti|jerontikoni|dorotheu|liturgjia|pasdarka|kungimi|zbritesoret|maksim-)/.test(b.file)) continue;
            try { const bk = await ag.load(b.file); (bk && bk.sections || []).forEach((s, si) => (s.items || []).forEach((it, ii) => Reg.add(m, `#/${b.key}/${si}/${ii}`, it.title, b.file === "sherbesa" || b.file === "pasdarka" || b.file === "akathisti" || b.file === "kungimi" ? "shërbesë" : "kapitull", { book: b.title, desc: s.title || "" }))); } catch (e) { /* */ }
          }
          Reg.items = [...m.values()];
        })();
        return Reg.items;
      })());
    },
    // mësohet vetë kur ndryshon aplikacioni: çdo faqe që hapet shton lidhjet e saj publike
    harvest() {
      const got = [];
      D.querySelectorAll(".pane-list a[href^='#/'], .pane-main a[href^='#/']").forEach((a) => {
        const r = a.getAttribute("href"); if (!r || PRIVATE.test(r) || /\/\d+\/\d+\/\d+/.test(r)) return;
        const t = (a.querySelector("b, h3, strong, .t") || a).textContent.replace(/\s+/g, " ").trim();
        if (t && t.length <= 70) got.push({ r, t });
      });
      if (!got.length) return;
      const old = ls.get("reg", []), seen = new Set(old.map((x) => x.r));
      let ch = false; got.forEach((g) => { if (!seen.has(g.r)) { old.push(g); seen.add(g.r); ch = true; } });
      if (ch) { ls.set("reg", old.slice(-900)); Reg.ready = null; Reg.build(); }
    },
    search(q, kinds) {
      const t = N(q).split(" ").filter((w) => w.length > 2 && !STOPW.has(w));
      if (!t.length) return [];
      return Reg.items.filter((x) => !kinds || kinds.includes(x.kind)).map((x) => {
        const hay = x.n + " " + N(x.desc || "") + " " + N(x.book || "");
        let s = 0; t.forEach((w) => { const st = w.slice(0, Math.max(4, Math.ceil(w.length * 0.62))); if (x.n.includes(st)) s += 2; else if (hay.includes(st)) s += 1; });
        if (x.n === N(q)) s += 4;
        return { x, s: s / t.length };
      }).filter((o) => o.s >= 0.75).sort((a, b) => b.s - a.s || a.x.title.length - b.x.title.length).slice(0, 6);
    },
  };
  /* ------------------------------------------------------------------ Etërit: kërkimi brenda telefonit (Thesari + librat e aplikacionit) */
  const SUF = ["imeve", "imet", "imin", "imit", "ueshme", "shme", "rine", "rat", "rit", "ria", "ise", "ime", "imi", "nte", "ues", "uar", "shem", "ve", "it", "in", "es", "et", "at", "ra", "ja", "je", "ne", "ni", "ur", "ri", "es", "a", "e", "i", "u"];
  const STOPF = new Set(N("dhe e te të në ne nga per për me më mua se si qe që ka kam ke kemi jam je është eshte ishte do të por ose ky kjo këto ato ai ajo i u një nje cili cila çfarë cfare ku kur pse sa mund duhet a apo nuk ska shume shumë pak edhe vetëm vetem tani sot thonë thone etërit eterit").split(" "));
  const stemF = (w) => { if (w.length <= 4) return w; for (const x of SUF) if (w.endsWith(x) && w.length - x.length >= 4) return w.slice(0, -x.length); return w; };
  const termsF = (q) => N(q).split(" ").filter((w) => w.length > 2 && !STOPF.has(w)).map(stemF);
  const Fathers = {
    P: null, df: null,
    async build() {
      if (Fathers.P) return Fathers.P;
      const P = [], ag = A();
      const blocks = (B) => (B || []).map((b) => (typeof b === "string" ? b : b && /^(p|q|v)$/.test(b.t || "p") && typeof b.x === "string" ? b.x : "")).map((x) => x.trim()).filter((x) => x.length > 40);
      try { const d = await ag.load("eterit"); ((d && d.quotes) || []).forEach((q) => q.t && P.push({ autori: q.a || "", vepra: q.c || "", kapitulli: "", teksti: q.t, hap: "" })); } catch (e) { /* */ }
      const books = { "maksim-mistagogjia": "Shën Maksim Pohuesi", "maksim-dashuria": "Shën Maksim Pohuesi", "maksim-fjala-asketike": "Shën Maksim Pohuesi", "maksim-teologjia": "Shën Maksim Pohuesi", dorotheu: "Ava Dorotheu i Gazës", jerontikoni: "Jerontikoni (Etërit e Shkretëtirës)" };
      const keyOf = {}; try { ag.books().forEach((b) => { keyOf[b.file] = b.key; }); } catch (e) { /* */ }
      for (const [f, au] of Object.entries(books)) {
        try {
          const b = await ag.load(f); if (!b) continue;
          (b.sections || []).forEach((sec, si) => (sec.items || []).forEach((it, ii) => blocks(it.blocks).forEach((x) => P.push({ autori: au, vepra: b.title || f, kapitulli: [sec.title, it.title].filter(Boolean).join(" · "), teksti: x, hap: `#/${keyOf[f] || f}/${si}/${ii}` }))));
        } catch (e) { /* */ }
      }
      const df = new Map();
      P.forEach((p) => { p.t = new Set(termsF(p.teksti + " " + p.autori + " " + p.vepra + " " + p.kapitulli)); p.t.forEach((w) => df.set(w, (df.get(w) || 0) + 1)); });
      Fathers.df = df; return (Fathers.P = P);
    },
    async search(q, k) {
      const P = await Fathers.build(), t = [...new Set(termsF(q))].slice(0, 14); if (!t.length || !P.length) return [];
      const n = P.length, idf = (w) => Math.log(1 + n / (1 + (Fathers.df.get(w) || 0)));
      const sc = [];
      for (const p of P) { let s = 0; for (const w of t) if (p.t.has(w)) s += idf(w); if (s > 0) sc.push([s / Math.sqrt(8 + p.t.size / 6), p]); }
      sc.sort((a, b) => b[0] - a[0]);
      const out = [], seen = {};
      for (const [, p] of sc) { const kk = p.autori + "|" + p.vepra; if ((seen[kk] || 0) >= 2) continue; seen[kk] = (seen[kk] || 0) + 1; out.push({ autori: p.autori, vepra: p.vepra, kapitulli: p.kapitulli, teksti: p.teksti.slice(0, 900), hap: p.hap }); if (out.length >= (k || 6)) break; }
      return out;
    },
  };
  const STOPW = new Set(N("një nje për per me më mua te të ne në nga dhe ose që qe se si ku cili cila çfarë cfare libri librin faqen faqja hap hape më hap gjej kërko kerko lexoj dua tregomë tregome mund ma ta i e a shumë shume dikë dike është eshte kam ke kemi jam jemi ishte duhet mirë mire keq sot nesër neser kur pse").split(" "));

  /* ------------------------------------------------------------------ kuptimi lokal i kërkesave (pa model, pa internet) */
  const VERB_OPEN = /\b(hap|hape|me hap|ma hap|shko|cho|coj|dua te lexoj|dua te shoh|shfaq)\b/;
  const VERB_FIND = /\b(gjej|me gjej|ma gjej|kerko|ku eshte|ku e gjej|ku gjendet|ku jane)\b/;
  const dayOff = (n) => (/\bpasneser\b/.test(n) ? 2 : /\bneser\b/.test(n) ? 1 : /\bdje\b/.test(n) ? -1 : 0);
  const DAYWORD = ["sot", "nesër", "pasnesër"];
  const hello = () => { const h = new Date().getHours(); return h < 11 ? "Mirëmëngjes" : h < 18 ? "Mirëdita" : "Mirëmbrëma"; };
  const named = () => (S().greet && pname && !/^unë$/i.test(pname) ? ", " + pname : "");

  async function verifyGo(r) {
    const before = route();
    if (!A().go(r)) return false;
    for (let i = 0; i < 20; i++) { await new Promise((z) => setTimeout(z, 100)); if (route() !== before || route() === r) return true; }
    return route() === r;
  }
  const waitMedia = (obj, test) => new Promise((res) => { let done = false; const fin = (v) => { if (!done) { done = true; res(v); } }; try { obj.onChange(() => fin(test())); } catch (e) { /* */ } setTimeout(() => fin(test()), 1600); });

  async function local(text, conv) {
    const n = N(text), ag = A(), out = { parts: [], acts: [] };
    const say = (x) => out.parts.push(x);
    if (!n) return null;
    // përshëndetje / falënderim / ndihmë
    if (/^(pershendetje|tungjatjeta|tung|c kemi|ckemi|mirembrema|miremengjes|miredita|mirdita|hello|hej|si je|si jeni|tung tung)( .{0,20})?$/.test(n) && n.split(" ").length <= 5)
      return { parts: [`${hello()}${named()}. Si mund të të ndihmoj?`] };
    if (/^(faleminderit|flm|rrofsh|te lumte|shume faleminderit)\b/.test(n) && n.split(" ").length <= 5) return { parts: ["Me gjithë qejf."] };
    if (/\b(cfare (mund|di) te (besh|bej)|si (te )?(te )?perdor|kush je|cfare je|si funksionon)\b/.test(n))
      return { parts: ["Jam Urtësia, asistentja e aplikacionit. Mund të të hap faqe, libra, lutje e shërbesa; të të them çfarë kremtojmë sot ose nesër dhe kreshmën e ditës; të nis ose ndal muzikën bizantine dhe Radio Ngjalljen; të vazhdoj librin ku e le; të ruaj diçka te të pëlqyerat; të mbaj mend vetëm atë që më thua ti. Për pyetje më të thella flasim bashkë, duke u mbështetur te Etërit."] };
    // kujtesa e qartë
    let mm = /^(mbaj mend|regjistro|shenoje|kujto) (se |qe |kete )?(.{4,})$/.exec(n);
    if (mm && !/\b(me kujto|kujtome)\b/.test(n)) {
      const raw = text.replace(/^\s*(mbaj mend|regjistro|shënoje|shenoje|kujto)\s*(se|që|qe|këtë|kete)?\s*/i, "").trim();
      return { parts: ["Ta ruaj këtë në kujtesën tënde personale?"], acts: [{ t: "Po, ruaje", run: async () => (Mem.add(raw, "fakt") ? "U ruajt. Mund ta shohësh ose ta fshish te Menaxho kujtesën." : "Kujtesa personale është e çaktivizuar te cilësimet.") }, { t: "Jo", run: async () => "Në rregull, nuk e ruaj." }] };
    }
    if (/\b(cfare mban mend|cfare di per mua|cfare ke ruajtur)\b/.test(n)) {
      const L = Mem.all(); return { parts: [L.length ? "Kam ruajtur vetëm këto që më ke thënë ti:\n" + L.slice(-12).map((m) => "· " + m.x).join("\n") : "Nuk kam ruajtur asgjë për ty."], acts: L.length ? [{ t: "Menaxho kujtesën", run: async () => { render("mem"); return null; } }] : [] };
    }
    mm = /\bditelindja (ime )?(eshte|bie)( me| ne)? (\d{1,2}) (janar|shkurt|mars|prill|maj|qershor|korrik|gusht|shtator|tetor|nentor|dhjetor)\b/.exec(n);
    if (mm) {
      const MO = ["janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nentor", "dhjetor"];
      const md = String(MO.indexOf(mm[5]) + 1).padStart(2, "0") + "-" + String(+mm[4]).padStart(2, "0");
      return { parts: [`Ta ruaj ditëlindjen (${+mm[4]} ${mm[5].replace("nentor", "nëntor")}) që të të uroj atë ditë?`], acts: [{ t: "Po", run: async () => { Mem.all().filter((x) => x.kind === "ditelindje").forEach((x) => Mem.del(x.id)); return Mem.add(`Ditëlindja: ${+mm[4]} ${mm[5]}`, "ditelindje", { md }) ? "U ruajt." : "Kujtesa personale është e çaktivizuar."; } }, { t: "Jo", run: async () => "Mirë." }] };
    }
    // kujto (në aplikacion, kur ta hapësh)
    mm = /\b(me kujto|ma kujto|kujtome|kujtomë)\b(.*)$/.exec(n);
    if (mm) {
      const off = dayOff(n), hm = /\bne (ora )?(\d{1,2})(?::(\d{2}))?\b/.exec(n);
      const due = new Date(); due.setDate(due.getDate() + (off > 0 ? off : 0)); due.setHours(hm ? +hm[2] : off ? 9 : due.getHours() + 1, hm && hm[3] ? +hm[3] : 0, 0, 0);
      const what = text.replace(/^.*?\b(më kujto|me kujto|ma kujto|kujtomë|kujtome)\b\s*/i, "").replace(/\b(nesër|neser|pasnesër|pasneser|sot)\b|\bnë (ora )?\d{1,2}(:\d{2})?\b/gi, "").trim() || "atë që më kërkove";
      const when = due.toLocaleString("sq-AL", { weekday: "long", hour: "2-digit", minute: "2-digit" });
      return { parts: [`Ta kujtoj «${what}» ${when}? Do të ta them kur të jesh në aplikacion.`], acts: [{ t: "Po", run: async () => (S().remind && Mem.add(what, "kujtese", { due: +due }) ? "U caktua." : "Kujtesat janë të çaktivizuara te cilësimet.") }, { t: "Jo", run: async () => "Mirë." }] };
    }
    // ngjarje që përdoruesi e përmend vetë → ofrohet pyetje pasuese (vetëm me pëlqim)
    mm = /\b(neser|pasneser|sot) (kam|do kem|do te kem|me pret) (nje |nje )?(takim|interviste|provim|operacion|udhetim|mbledhje|feste|dasem|pagezim|vizite)\b/.exec(n);
    if (mm && S().follow) {
      const off = dayOff(n), due = new Date(); due.setDate(due.getDate() + off); due.setHours(19, 0, 0, 0);
      out.followOffer = { x: text.trim().slice(0, 200), due: +due };
    }
    // muzika dhe radio
    if (/\b(muzik|psalt|kenge bizantin|bizantin)/.test(n) && window.Music) {
      if (/\b(ndal|pauz|fik|mbyll|stop)/.test(n)) { try { Music.pause(); } catch (e) { /* */ } return { parts: ["Muzika u ndal."] }; }
      if (/\b(luaj|nis|vendos|ndiz|hap|filloj|fillo|degjoj)/.test(n)) {
        try { Music.play(); } catch (e) { return { parts: ["Nuk arrita ta nis muzikën."] }; }
        const ok = await waitMedia(Music, () => !!D.querySelector("#musicDisc.on, #musicDisc.playing, .disc.on, .disc.playing") || true);
        return { parts: [ok ? "Po luhet muzika bizantine." : "Nuk arrita ta nis muzikën."] };
      }
    }
    if (/\bradio/.test(n) && window.Radio) {
      if (/\b(ndal|fik|mbyll|stop|hiq)/.test(n)) { try { Radio.stop(); } catch (e) { /* */ } const ok = await waitMedia(Radio, () => !Radio.playing); return { parts: [ok ? "Radio Ngjallja u ndal." : "Radio nuk u ndal."] }; }
      if (/\b(luaj|nis|ndiz|hap|vendos|degjoj)/.test(n)) { try { Radio.play(); } catch (e) { /* */ } const ok = await waitMedia(Radio, () => !!Radio.playing); return { parts: [ok ? "Po nis Radio Ngjallja." : "Radio nuk po lidhet tani; provo pak më vonë."] }; }
    }
    if (/^(kthehu|mbrapa|kthemu|kthehu mbrapa)\b/.test(n)) { A().back(); return { parts: ["U ktheva një faqe mbrapa."] }; }
    // vazhdo leximin
    if (/\b(vazhdo|rifillo|ku mbeta|ku e lashe|ku e lash)\b/.test(n) && /\b(lexim|libr|lexoja|mbeta|lashe|lash)\b/.test(n)) {
      const L = ls.get(K("read"), []); const last = L[0];
      if (!last) return { parts: ["Nuk kam ende të ruajtur ndonjë lexim tëndin. Kur të lexosh një libër, do ta mbaj mend ku mbete."] };
      const ok = await verifyGo(last.h);
      if (ok) setTimeout(() => { const sc = $(".pane-main"); if (sc) sc.scrollTop = last.top || 0; }, 700);
      return { parts: [ok ? `Po vazhdojmë: «${last.title || "leximi i fundit"}».` : "Nuk arrita ta hap leximin e fundit."] };
    }
    // kalendari: festa, kujtimi, kreshma, leximet
    if (/\b(sot|neser|pasneser|dje)\b/.test(n) && /\b(shenjt|fest|kremt|kujtoj|kreshm|agjer|ungjill|apostull|lexim|cfare dite|sinaksar|kalendar)/.test(n) || /\bcfare (feste|kremte) kemi\b/.test(n)) {
      const off = dayOff(n); let d;
      try { d = await A().day(off); } catch (e) { return { parts: ["Nuk arrita t'i marr të dhënat e kalendarit."] }; }
      const w = off === -1 ? "Dje" : off >= 0 ? DAYWORD[off].charAt(0).toUpperCase() + DAYWORD[off].slice(1) : "";
      const bits = [];
      const mem = (d.kal || d.title || d.memory || "").replace(/\.\s*$/, "");
      if (d.feast) bits.push(`${w} kremtojmë: ${d.feast}.`);
      if (mem && mem !== d.feast) bits.push(`${d.feast ? "Kujtojmë edhe" : w + " kujtojmë"}: ${mem}.`);
      if (d.fast) bits.push(`Kreshma e ditës: ${d.fast}${d.period ? " · " + d.period : ""}.`);
      if (/\b(ungjill|lexim)/.test(n) && (d.kalEv || d.gospel)) bits.push(`Ungjilli: ${d.kalEv || d.gospel}.`);
      if (/\b(apostull|lexim)/.test(n) && (d.kalAp || d.apostle)) bits.push(`Apostulli: ${d.kalAp || d.apostle}.`);
      if (!bits.length) bits.push("Nuk gjeta të dhëna për këtë ditë në kalendar.");
      out.parts.push(bits.join(" "));
      out.acts.push({ t: "Hap kalendarin", go: d.calendar });
      if (!off && d.gospelRoute && /\bungjill/.test(n)) out.acts.push({ t: "Lexo Ungjillin", go: d.gospelRoute });
      if (!off && d.apostleRoute && /\bapostull/.test(n)) out.acts.push({ t: "Lexo Apostullin", go: d.apostleRoute });
      if (/\b(sherbes|hape|hap)/.test(n)) { if (!off) { const ok = await verifyGo("#/sherbesa-dites"); out.parts.push(ok ? "Po hap Shërbesat e ditës." : "Nuk arrita t'i hap Shërbesat e ditës."); } else out.acts.push({ t: "Shërbesat sipas Tipikosë", go: "#/tipikoja-ditet" }); }
      return out;
    }
    // ruaj përgjigjen e fundit
    if (/^(ruaje|ruaj kete|ruaje pergjigjen|ruaj pergjigjen)$/.test(n) && !(conv && conv.lastFound)) {
      const last = conv && [...conv.msgs].reverse().find((m) => m.r === "a" && m.x.length > 20);
      if (!last) return { parts: ["Nuk ka ende ndonjë përgjigje për të ruajtur."] };
      const ok = A().like({ id: "urt:" + last.ts, text: last.x.slice(0, 1200), ref: "Urtësia", link: "" });
      return { parts: [ok ? "U ruajt te të pëlqyerat." : "Nuk arrita ta ruaj."] };
    }
    // hap / gjej (edhe me disa hapa: «gjej një lutje për mbrëmjen, ruaje dhe hape»)
    if (VERB_OPEN.test(n) || VERB_FIND.test(n) || /^(lutj|sherbes|libr)/.test(n)) {
      await Reg.build();
      const steps = text.split(/\s*(?:,|;|\bdhe pastaj\b|\bpastaj\b|\bdhe\b)\s*(?=(?:më |me |ma )?(?:hap|hape|ruaj|ruaje|gjej|luaj|nis|ndal|shko|vazhdo|lexo)\b)/i).filter(Boolean);
      let found = conv && conv.lastFound || null;
      for (const st of steps) {
        const s = N(st);
        if (/^(ruaje|ruaj)\b/.test(s) && found) {
          const ok = A().like({ id: "urt:r:" + found.route, text: found.title + (found.book ? " · " + found.book : ""), ref: "Urtësia · " + (found.kind || "faqe"), link: found.route });
          say(ok ? `«${found.title}» u ruajt te të pëlqyerat.` : "Nuk arrita ta ruaj."); continue;
        }
        if (/^(hape|hapi|lexo|lexoje)\b/.test(s) && found) { const ok = await verifyGo(found.route); say(ok ? `Po hap «${found.title}».` : `Nuk arrita ta hap «${found.title}».`); continue; }
        const q = st.replace(/^\s*(më |me |ma )?(hap|hape|shko te|shko tek|shko|çoj te|coj te|gjej|kërko|kerko|ku është|ku eshte|ku e gjej|ku gjendet|dua të lexoj|dua te lexoj|dua të shoh|shfaq)\s*/i, "")
          .replace(/^(një|nje|ndonjë|ndonje|faqen e|faqen|librin|te|tek)\s+/i, "").trim();
        let kinds = null;
        if (/\blutj/.test(s)) kinds = ["lutje", "shërbesë", "faqe"];
        else if (/\bsherbes/.test(s)) kinds = ["shërbesë", "lutje", "faqe"];
        const hits = Reg.search(q.replace(/\b(lutje|lutjen|shërbesën|sherbesen)\b/gi, (w) => (kinds ? "" : w)).trim() || q, kinds);
        if (!hits.length) { found = null; if (conv) conv.lastFound = null; say(`Nuk gjeta në aplikacion diçka për «${q}».`); continue; }
        found = hits[0].x; if (conv) conv.lastFound = found;
        const clear = hits.length === 1 || hits[0].s - hits[1].s >= 0.5;
        if (VERB_OPEN.test(s) && clear) { const ok = await verifyGo(found.route); say(ok ? `Po hap «${found.title}».` : `Nuk arrita ta hap «${found.title}».`); }
        else if (/\bku (eshte|e gjej|gjendet)\b/.test(s)) {
          const el = [...D.querySelectorAll(`a[href="${CSS.escape(found.route)}"]`)].find((a) => a.offsetParent);
          say(el ? `«${found.title}» e ke këtu në ekran; po ta tregoj.` : found.group ? `«${found.title}» e gjen te Lexo, në grupin «${found.group}».` : `«${found.title}» mund ta hapësh nga këtu:`); if (el) UI.guide(el);
          out.acts.push({ t: "Hape", go: found.route });
        } else {
          if (clear && steps.length > 1) say(`Gjeta «${found.title}»${found.book ? " (" + found.book + ")" : ""}.`);
          else { say(hits.length > 1 ? "Gjeta këto:" : `Gjeta «${found.title}».`); hits.slice(0, 5).forEach((h) => out.acts.push({ t: h.x.title + (h.x.book ? " · " + h.x.book : ""), go: h.x.route, pick: h.x })); }
        }
      }
      return out.parts.length ? out : null;
    }
    return out.followOffer ? Object.assign(out, { pass: true }) : null;
  }

  /* ------------------------------------------------------------------ biseda online (Gemini falas + Etërit) me veprime të vërteta */
  let ctl = null;
  async function streamOnce(sv, body, onText) {
    const r = await fetch(sv.url.replace(/\/$/, "") + "/chat", { method: "POST", headers: Object.assign({ "content-type": "application/json", "x-urt-app": APP_ID }, sv.key ? { "x-urt-key": sv.key } : {}), body: JSON.stringify(body), signal: ctl.signal });
    if (r.status === 401) return { why: "pair" };
    if (r.status === 429) return { why: "shume" };
    if (!r.ok || !r.body) return { why: "server" };
    const rd = r.body.getReader(), dec = new TextDecoder(); let buf = "", got = "", why = "", calls = [], turn = null;
    for (;;) {
      const { value, done } = await rd.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      let i; while ((i = buf.indexOf("\n\n")) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 2);
        if (!line.startsWith("data:")) continue;
        let o; try { o = JSON.parse(line.slice(5)); } catch (e) { continue; }
        if (o.t === "text") { got += o.d; onText(got); } else if (o.t === "call") calls.push(o); else if (o.t === "turn") turn = o.parts; else if (o.t === "unavailable") why = o.d;
      }
    }
    return { text: got, calls, turn, why };
  }
  async function online(conv, text, onText, acts) {
    const sv = srv(), s = S();
    if (!sv.url || !s.online || !navigator.onLine) return { ok: false, why: !sv.url ? "server" : !s.online ? "consent" : "offline" };
    ctl = new AbortController();
    const myPid = pid;
    await Reg.build();
    const rel = Reg.search(text).slice(0, 5).map((h) => ({ rruga: h.x.route, titulli: h.x.title }));
    const h = route();
    const sel = !PRIVATE.test(h) ? String(window.getSelection ? window.getSelection() : "").trim().slice(0, 1200) : "";
    const pageT = !PRIVATE.test(h) ? (($(".reading-title") || $(".pane-main h2") || $(".pane-list h1") || {}).textContent || "").trim().slice(0, 120) : "";
    let passages = []; try { passages = await Promise.race([new Promise((z) => setTimeout(() => z([]), 3500)), Fathers.search(conv.msgs.filter((m) => m.r === "u").slice(-2).map((m) => m.x).join(" "), 6)]); } catch (e) { /* */ }
    const base = {
      messages: conv.msgs.filter((m) => (m.r === "u" || m.r === "a") && m.x).slice(-14).map((m) => ({ r: m.r, x: m.x })),
      memory: s.mem && !conv.temp ? Mem.relevant(text, 6) : [], name: s.greet ? pname : "", now: new Date().toString().slice(0, 24),
      context: { faqja: h, titulli: pageT, teksti_i_zgjedhur: sel, faqe_te_mundshme: rel, sot: new Date().toISOString().slice(0, 10) },
      passages, tools: true,
    };
    const turns = [], notes = []; let all = "", ran = 0;
    try {
      for (let round = 0; round < 5; round++) {
        const r = await streamOnce(sv, Object.assign({}, base, { turns }), (got) => onText((all ? all + "\n\n" : "") + got));
        if (pid !== myPid) { ctl.abort(); return { ok: false, why: "profile" }; }
        if (r.text) all = (all ? all + "\n\n" : "") + r.text;
        if (!r.calls || !r.calls.length) { if (!all && !ran) return { ok: false, why: r.why || "server" }; break; }
        const resp = [];
        for (const c of r.calls) {
          setState("executing"); ran++;
          let out; try { out = await runTool(c.name, c.args || {}, acts, conv); } catch (e) { out = { ok: false, gabim: "veprimi dështoi" }; }
          if (out && out.msg) notes.push(out.msg);
          resp.push({ functionResponse: { name: c.name, response: out || { ok: false } } });
        }
        turns.push({ role: "model", parts: r.turn || r.calls.map((c) => ({ functionCall: { name: c.name, args: c.args || {} } })) }, { role: "user", parts: resp });
        setState("responding");
      }
    } catch (e) { if (e.name === "AbortError") return { ok: false, why: "stopped" }; if (!ran) return { ok: false, why: "server" }; }
    finally { ctl = null; }
    if (!all && notes.length) all = notes.join(" ");
    return all ? { ok: true, text: all } : { ok: false, why: "server" };
  }

  /* ------------------------------------------------------------------ mjetet: secili kryhet me veprimet e aplikacionit dhe kthen gjendjen e vërtetë */
  const OKROUTE = (r) => typeof r === "string" && /^#\/[\p{L}\p{N}\-\/%?=.&_]{0,120}$/u.test(r) && !PRIVATE.test(r);
  const kindsOf = { lutje: ["lutje", "shërbesë", "faqe"], sherbese: ["shërbesë", "lutje", "faqe"], liber: ["libër", "kapitull"], faqe: ["faqe", "seksion", "libër"] };
  async function runTool(name, a, acts, conv) {
    const ag = A(), str = (x, n) => String(x == null ? "" : x).trim().slice(0, n || 200);
    switch (name) {
      case "kerko": {
        await Reg.build();
        let hits = Reg.search(str(a.pyetja, 120), kindsOf[a.lloji] || null);
        if (!hits.length && kindsOf[a.lloji]) hits = Reg.search(str(a.pyetja, 120));
        if (hits[0] && conv) conv.lastFound = hits[0].x;
        return { ok: true, rezultate: hits.slice(0, 6).map((x) => ({ titulli: x.x.title, rruga: x.x.route, lloji: x.x.kind, libri: x.x.book || x.x.group || "" })) };
      }
      case "hap_faqe": {
        const r = str(a.rruga, 130); if (!OKROUTE(r)) return { ok: false, arsye: "rrugë e pavlefshme" };
        const ok = await verifyGo(r); if (ok) UI.opened = true;
        return ok ? { ok: true, hapur: r } : { ok: false, arsye: "faqja nuk u hap" };
      }
      case "tregoje_ne_ekran": {
        const r = str(a.rruga, 130), el = OKROUTE(r) && [...D.querySelectorAll(`a[href="${CSS.escape(r)}"]`)].find((x) => x.offsetParent);
        if (!el) return { ok: false, arsye: "nuk është në ekranin e tanishëm" };
        UI.guide(el); return { ok: true };
      }
      case "kthehu_mbrapa": ag.back(); return { ok: true };
      case "vazhdo_leximin": {
        const last = ls.get(K("read"), [])[0]; if (!last) return { ok: false, arsye: "nuk ka lexim të ruajtur" };
        const ok = await verifyGo(last.h); if (ok) { UI.opened = true; setTimeout(() => { const sc = $(".pane-main"); if (sc) sc.scrollTop = last.top || 0; }, 700); }
        return { ok, titulli: last.title };
      }
      case "kalendari": {
        const off = clamp(Math.round(+a.dita || 0), -7, 60), d = await ag.day(off);
        return { ok: true, data: d.date, dita_javes: d.weekday, festa: d.feast, kujtimi: d.kal || d.title || d.memory, kreshma: d.fast, periudha: d.period, apostulli: d.kalAp || d.apostle || "", ungjilli: d.kalEv || d.gospel || "", rruga: d.calendar };
      }
      case "dita_e_emrit": { const L = await ag.nameDays(str(a.emri, 40)); return { ok: true, kandidatet: L.map((x) => ({ data: x.md, kujtimi: x.x })) }; }
      case "muzika": {
        if (!window.Music) return { ok: false };
        if (a.veprimi === "ndal") { try { Music.pause(); } catch (e) { /* */ } return { ok: true, msg: "Muzika u ndal." }; }
        try { Music.play(); } catch (e) { return { ok: false }; } await waitMedia(Music, () => true); return { ok: true, msg: "Po luhet muzika bizantine." };
      }
      case "radio": {
        if (!window.Radio) return { ok: false };
        if (a.veprimi === "ndal") { try { Radio.stop(); } catch (e) { /* */ } const ok = await waitMedia(Radio, () => !Radio.playing); return { ok }; }
        try { Radio.play(); } catch (e) { /* */ } const ok = await waitMedia(Radio, () => !!Radio.playing); return { ok, arsye: ok ? "" : "radio nuk po lidhet tani" };
      }
      case "ruaj_te_pelqyerat": {
        const t = str(a.teksti, 1200); if (!t) return { ok: false };
        const ok = ag.like({ id: "urt:" + Date.now().toString(36), text: t, ref: str(a.burimi, 120) || "Urtësia", link: OKROUTE(a.rruga) ? a.rruga : "" });
        return { ok };
      }
      case "mbaj_mend": {
        const m = Mem.add(str(a.teksti, 400), "fakt"); if (!m) return { ok: false, arsye: "kujtesa personale është e çaktivizuar" };
        acts.push({ t: "Hiqe nga kujtesa", run: async () => { Mem.del(m.id); return "U hoq."; } });
        return { ok: true };
      }
      case "harro": {
        const w = N(a.pershkrimi).split(" ").filter((x) => x.length > 3).map((x) => x.slice(0, 5));
        const L = Mem.all().filter((m) => w.length && w.some((x) => N(m.x).includes(x)));
        if (!L.length) return { ok: false, arsye: "nuk u gjet asgjë e tillë në kujtesë" };
        acts.push({ t: L.length > 1 ? `Po, fshi ${L.length}` : "Po, fshije", run: async () => { L.forEach((m) => Mem.del(m.id)); return L.length > 1 ? `U fshinë ${L.length}.` : "U fshi."; } }, { t: "Jo", run: async () => "Mirë, nuk fshiva asgjë." });
        return { ok: true, pret_konfirmimin_e_perdoruesit: true, gjetur: L.map((m) => m.x).slice(0, 8) };
      }
      case "kujtesa": return { ok: true, kujtesa: Mem.all().filter((m) => m.kind !== "kujtese-e-kryer").slice(-20).map((m) => ({ teksti: m.x, lloji: m.kind, kur: m.due ? new Date(m.due).toString().slice(0, 21) : "" })) };
      case "kujtome": {
        const due = Date.parse(str(a.kur, 40)); if (!(due > Date.now() - 6e4) || due > Date.now() + 400 * 864e5) return { ok: false, arsye: "data/ora nuk është e vlefshme" };
        if (!S().remind) return { ok: false, arsye: "kujtesat janë të çaktivizuara te cilësimet" };
        const m = Mem.add(str(a.teksti, 300), "kujtese", { due }); if (!m) return { ok: false, arsye: "kujtesa personale është e çaktivizuar" };
        acts.push({ t: "Anuloje", run: async () => { Mem.del(m.id); return "Kujtesa u anulua."; } });
        return { ok: true, kur: new Date(due).toLocaleString("sq-AL", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) };
      }
      case "ruaj_person": {
        if (!S().mem) return { ok: false, arsye: "kujtesa personale është e çaktivizuar" };
        const nm = str(a.emri, 60); if (!nm) return { ok: false };
        const x = People.put({ emri: nm, lidhja: a.lidhja, shenim: a.shenim, ditelindja: a.ditelindja, dita_emrit: a.dita_emrit });
        acts.push({ t: "Njerëzit e mi", run: async () => { render("mem"); return null; } });
        return { ok: true, ruajtur: { emri: x.emri, lidhja: x.lidhja || "", ditelindja: x.ditelindja || "", dita_emrit: x.dita_emrit || "" } };
      }
      case "fshi_person": {
        const L = People.find(str(a.emri, 60)); if (!L.length) return { ok: false, arsye: "nuk u gjet ky emër" };
        acts.push({ t: `Po, fshi ${L.map((x) => x.emri).join(", ")}`, run: async () => { L.forEach((x) => People.del(x.id)); return "U fshi."; } }, { t: "Jo", run: async () => "Mirë." });
        return { ok: true, pret_konfirmimin_e_perdoruesit: true };
      }
      case "personat": return { ok: true, personat: People.all().map((x) => ({ emri: x.emri, lidhja: x.lidhja || "", ditelindja: x.ditelindja || "", dita_emrit: x.dita_emrit || "" })) };
      case "urim": {
        const t = str(a.teksti, 700); if (!t) return { ok: false };
        acts.push({ t: "Kopjo urimin", run: async () => { try { await navigator.clipboard.writeText(t); return "U kopjua."; } catch (e) { return "Nuk u kopjua."; } } });
        if (navigator.share) acts.push({ t: "Dërgoje", run: async () => { try { await navigator.share({ text: t }); return null; } catch (e) { return null; } } });
        return { ok: true, pret_perdoruesin: "kopjo ose dërgo" };
      }
      case "temat": return { ok: true, aktuale: ag.theme(), temat: ag.themes().map((x) => ({ kodi: x.k, emri: x.name, pershkrimi: x.desc })) };
      case "vendos_temen": { const ok = ag.setTheme(str(a.kodi, 30)); return { ok, aktuale: ag.theme() }; }
      case "madhesia_e_tekstit": { const ok = ag.setReadSize(a.madhesia); return { ok, madhesia: ag.readSize() }; }
      case "shenim_i_ri": { const t = str(a.teksti, 2000); if (!t) return { ok: false }; UI.close(); const ok = ag.noteDraft({ text: t, ref: "Urtësia" }); return { ok }; }
    }
    return { ok: false, arsye: "mjet i panjohur" };
  }
  // pa server: një fjalë e vërtetë e Etërve nga Thesari i aplikacionit (me autorin), jo përgjigje e shpikur
  async function offlineFathers(text) {
    try {
      const d = await A().load("eterit"); const Q = (d && d.quotes) || [];
      const t = N(text).split(" ").filter((w) => w.length > 4 && !STOPW.has(w)).map((w) => w.slice(0, 5));
      if (!t.length) return null;
      const best = Q.map((q) => ({ q, s: t.reduce((a, w) => a + (N(q.t).includes(w) ? 1 : 0), 0) })).filter((o) => o.s > 0).sort((a, b) => b.s - a.s)[0];
      return best ? best.q : null;
    } catch (e) { return null; }
  }

  /* ------------------------------------------------------------------ ndërfaqja: pika e gjallë dhe formimi i lëngshëm */
  const UI = {};
  let dot, layer, panel, body, input, conv = null, open = false, state = "dormant", unfloat = null;
  // forma: pikë drite e ngjitur pas anës së ekranit (jo rreth tjetër pranë diskut të muzikës)
  const TB = () => ({ bw: 40, h: innerWidth < 380 ? 58 : 64, cw: 20 });
  const springs = { u: 0, v: 0, target: 0 };
  let P = null, Dp = { x: 0, y: 0, edge: "r", slim: false }, raf = 0, lastT = 0, dragging = false;
  const navB = () => D.querySelector(".nav-btn[data-urt]");
  // kur Urtësia ka vendin në shirit, gjithçka (paneli, flluska) lind nga simboli i butonit
  const coreR = () => { const nb = navB(); if (nb && nb.offsetParent) { const r = (nb.querySelector("svg") || nb).getBoundingClientRect(); if (r.width) return { x: r.left - 9, y: r.top - 9, w: r.width + 18, h: r.height + 18, nav: true }; }
    const t = TB(), w = Dp.slim ? 6 : t.cw; return { x: Dp.edge === "l" ? Dp.x : Dp.x + t.bw - w, y: Dp.y, w, h: t.h }; };

  function setState(s) { state = s; if (dot) dot.dataset.st = s; if (layer) layer.dataset.st = s; const nb = navB(); if (nb) nb.dataset.st = s; }

  function build() {
    dot = D.createElement("button");
    dot.className = "urt-dot"; dot.type = "button"; dot.setAttribute("aria-label", "Urtësia"); dot.setAttribute("aria-expanded", "false");
    dot.innerHTML = `<i class="urt-core"></i><i class="urt-ring"></i>`;
    layer = D.createElement("div"); layer.className = "urt-layer"; layer.hidden = true;
    layer.innerHTML = `<div class="urt-panel" role="dialog" aria-label="Urtësia">
      <header class="urt-hd"><b>Urtësia</b><span class="urt-hd-s"></span>
        <button class="urt-ib" data-u="new" aria-label="Bisedë e re"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>
        <button class="urt-ib" data-u="hist" aria-label="Bisedat"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg></button>
        <button class="urt-ib" data-u="set" aria-label="Cilësimet e Urtësisë"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/></svg></button>
        <button class="urt-ib" data-u="close" aria-label="Mbyll"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header>
      <div class="urt-body" aria-live="polite"></div>
      <form class="urt-in"><textarea rows="1" placeholder="Shkruaj këtu…" aria-label="Mesazhi për Urtësinë" enterkeyhint="send"></textarea>
        <button class="urt-send" type="submit" aria-label="Dërgo"><svg viewBox="0 0 24 24"><path d="M5 12h13M13 6l6 6-6 6"/></svg></button></form></div>`;
    D.body.append(layer, dot);
    panel = $(".urt-panel", layer); body = $(".urt-body", layer); input = $("textarea", layer);
    bindDot(); bindPanel();
  }

  /* — vendi: matet gjeometria e vërtetë e diskut të muzikës, radios, butonave të Kreut, navigimit, kërkimit dhe paneleve;
       pastaj kontrollohet që nën të të mos ketë tekst, ikona apo kontrolle. Kur s'ka vend të plotë, mbetet vetëm një fije drite. — */
  const PROT = "#musicDisc, #radioPill, .reel-rail, .rail-btn, .nav, .back-btn, .pf-find, .sheet:not([hidden]), #musicSheet:not([hidden]), .toast, .urt-bub, .fx-cl-head, .page-head";
  const CONTENT = "a, button, input, textarea, select, [role=button], img, svg, p, h1, h2, h3, h4, li, blockquote, .verse, .reel-text, .reel-ref, .ic-img, .ib-stack, .door, .qk, .tile, video, canvas, iframe, label";
  function protRects() {
    const out = [];
    D.querySelectorAll(PROT).forEach((e) => {
      if (e.hidden || dot.contains(e) || layer.contains(e)) return;
      const r = e.getBoundingClientRect(); if (!r.width || !r.height) return;
      const cs = getComputedStyle(e); if (cs.visibility === "hidden" || cs.display === "none" || +cs.opacity === 0) return;
      out.push(r);
    });
    return out;
  }
  const hitR = (c, R, m) => R.some((r) => c.x < r.right + m && c.x + c.w > r.left - m && c.y < r.bottom + m && c.y + c.h > r.top - m);
  function contentFree(c) {
    for (const fx of [0.2, 0.5, 0.85]) for (const fy of [0.05, 0.3, 0.5, 0.7, 0.95]) {
      const px = clamp(c.x + fx * c.w, 1, innerWidth - 1), py = c.y + fy * c.h;
      const els = D.elementsFromPoint(px, py).filter((e) => !dot.contains(e) && !layer.contains(e));
      if (els[0] && els[0].closest(CONTENT)) return false;
    }
    return true;
  }
  function place(force) {
    if (!dot || open || dragging) return;
    const t = TB(), vv = window.visualViewport, H = vv ? vv.height : innerHeight, W = innerWidth;
    const R = protRects(), pin = ls.get(K("pos"), null);
    const fr = [0.55, 0.47, 0.63, 0.39, 0.71, 0.31, 0.79];
    const edges = pin && pin.edge ? [pin.edge, pin.edge === "l" ? "r" : "l"] : ["r", "l"];
    const cand = [];
    edges.forEach((e, i) => { if (!i && pin && pin.y != null) cand.push([e, pin.y * H]); fr.forEach((f) => cand.push([e, f * H - t.h / 2])); });
    const rectOf = (e, y, slim) => { const w = slim ? 6 : t.cw; return { x: e === "l" ? 0 : W - w, y, w, h: t.h }; };
    let pick = null;
    // Kreu: gjithmonë mbi butonin «Pëlqej» të videos/ikonës që shihet, në të njëjtën buzë (pa përplasje me shiritin)
    const like = /^#?\/?$/.test(route()) && [...D.querySelectorAll('.reel-rail .rail-btn[data-act="like"]')].map((e) => e.getBoundingClientRect()).find((r) => r.width && r.top >= 0 && r.bottom <= H);
    if (like) pick = ["r", clamp(like.top - t.h - 12, 56, H - t.h - 8), false];
    const reading = CALM.test(route()) && !pin;   // në lutje e lexim: vetëm fije drite, që të mos afrohet te teksti
    // vendi ku e la vetë përdoruesi respektohet: aty si pikë e plotë, ose të paktën si fije drite
    if (!pick && pin && pin.y != null && pin.edge) {
      const y0 = clamp(pin.y * H, 56, H - t.h - 8), c0 = rectOf(pin.edge, y0, false);
      if (!reading && !hitR(c0, R, 12) && contentFree(c0)) pick = [pin.edge, y0, false];
      else if (!hitR(rectOf(pin.edge, y0, true), R, 10)) pick = [pin.edge, y0, true];
    }
    if (!reading && !pick) for (const [e, y] of cand) { if (y < 56 || y + t.h > H - 8) continue; const c = rectOf(e, y, false); if (!hitR(c, R, 12) && contentFree(c)) { pick = [e, y, false]; break; } }
    if (!pick) for (const [e, y] of cand) { if (y < 56 || y + t.h > H - 8) continue; if (!hitR(rectOf(e, y, true), R, 10)) { pick = [e, y, true]; break; } }
    if (!pick) pick = ["r", 0.55 * H - t.h / 2, true];
    const [edge, y, slim] = pick, x = edge === "l" ? 0 : W - t.bw;
    if (!force && edge === Dp.edge && slim === Dp.slim && Math.abs(y - Dp.y) < 2 && Math.abs(x - Dp.x) < 2) return;
    Dp = { x, y, edge, slim };
    dot.dataset.edge = edge; dot.classList.toggle("slim", slim);
    dot.style.setProperty("--h", t.h + "px");
    dot.style.transform = `translate3d(${f1(x)}px, ${f1(y)}px, 0)`;
  }

  // rikontroll i lehtë: lëviz vetëm kur vendi zihet (p.sh. hapet një panel, del disku) ose kur fija mund të bëhet pikë e plotë
  function recheck() {
    if (!dot || open || dragging || dot.hidden || D.hidden) return;
    const c = coreR(), R = protRects();
    if (Dp.slim || hitR(c, R, 8) || (!Dp.slim && !contentFree(c))) place();
  }

  function bindDot() {
    // tërheqja: ndjek gishtin në çdo kuadër (rAF), pa rivendosje automatike gjatë saj; shtrihet lehtë si pikë lëngu
    // sipas shpejtësisë; kur lëshohet, rrëshqet butë te buza më e afërt, duke vazhduar pak lëvizjen e gishtit
    let st = null, fr = 0;
    const paint = () => {
      fr = 0; if (!st || !st.drag) return;
      const t = TB(), now = performance.now();
      const x = clamp(st.ox + st.dx, 0, innerWidth - t.bw), y = clamp(st.oy + st.dy, 56, innerHeight - t.h - 8);
      const dt = Math.max(8, now - st.pt);
      st.vx = st.vx * 0.6 + ((x - Dp.x) / dt) * 0.4; st.vy = st.vy * 0.6 + ((y - Dp.y) / dt) * 0.4; st.pt = now;
      Dp = Object.assign({}, Dp, { x, y });
      const sp = Math.min(1, Math.hypot(st.vx, st.vy) / 2.2), ang = Math.atan2(st.vy, st.vx);
      const k = reduced() ? 0 : 0.16 * sp;
      dot.style.setProperty("--sx", f1(1 + k * Math.abs(Math.cos(ang)) - k * 0.5 * Math.abs(Math.sin(ang))));
      dot.style.setProperty("--sy", f1(1 + k * Math.abs(Math.sin(ang)) - k * 0.5 * Math.abs(Math.cos(ang))));
      dot.style.transform = `translate3d(${f1(x)}px, ${f1(y)}px, 0)`;
    };
    dot.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      st = { x: e.clientX, y: e.clientY, ox: Dp.x, oy: Dp.y, dx: 0, dy: 0, drag: false, vx: 0, vy: 0, pt: performance.now() };
      try { dot.setPointerCapture(e.pointerId); } catch (er) { /* */ }
      dot.classList.add("press");
    });
    dot.addEventListener("pointermove", (e) => {
      if (!st) return;
      st.dx = e.clientX - st.x; st.dy = e.clientY - st.y;
      if (!st.drag && Math.hypot(st.dx, st.dy) > 6) { st.drag = true; dragging = true; dot.classList.remove("drop"); dot.classList.add("drag"); }
      if (st.drag && !fr) fr = requestAnimationFrame(paint);
    }, { passive: true });
    const end = (cancel) => {
      if (!st) return;
      const was = st; st = null; if (fr) { cancelAnimationFrame(fr); fr = 0; }
      dot.classList.remove("press", "drag");
      dot.style.setProperty("--sx", 1); dot.style.setProperty("--sy", 1);
      if (!was.drag) { if (!cancel) { if (open) UI.close(); else UI.open(); } return; }
      // vazhdimi i lëvizjes (inerci e shkurtër), pastaj buza më e afërt
      const t = TB(), H = innerHeight;
      const fx = Dp.x + t.bw / 2 + clamp(was.vx, -3, 3) * 140, fy = clamp(Dp.y + clamp(was.vy, -3, 3) * 140, 56, H - t.h - 8);
      const edge = fx < innerWidth / 2 ? "l" : "r";
      ls.set(K("pos"), { edge, y: fy / H });
      dot.classList.add("drop");
      dragging = false;
      place(true);
      setTimeout(() => dot.classList.remove("drop"), 700);
    };
    dot.addEventListener("pointerup", () => end(false));
    dot.addEventListener("pointercancel", () => end(true));
    dot.addEventListener("lostpointercapture", () => { if (st && st.drag) end(true); });
    dot.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open ? UI.close() : UI.open(); } });
  }

  /* — gjeometria: rreth → pikë → kapsulë → sipërfaqe; me qafë lëngu që hollohet dhe shkëputet — */
  function rrPath(x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2)); const k = r * 0.5523, X = x + w, Y = y + h;
    return `M${f1(x + r)} ${f1(y)}H${f1(X - r)}C${f1(X - r + k)} ${f1(y)} ${f1(X)} ${f1(y + r - k)} ${f1(X)} ${f1(y + r)}V${f1(Y - r)}C${f1(X)} ${f1(Y - r + k)} ${f1(X - r + k)} ${f1(Y)} ${f1(X - r)} ${f1(Y)}H${f1(x + r)}C${f1(x + r - k)} ${f1(Y)} ${f1(x)} ${f1(Y - r + k)} ${f1(x)} ${f1(Y - r)}V${f1(y + r)}C${f1(x)} ${f1(y + r - k)} ${f1(x + r - k)} ${f1(y)} ${f1(x + r)} ${f1(y)}Z`;
  }
  function neckPath(cx, ya, wa, yb, wb) {   // nga buza e pikës (ya) te buza e sipërfaqes (yb), anët e përkulura brenda
    const m = (ya + yb) / 2, up = yb < ya;
    const L = (w, yy) => `${f1(cx - w / 2)} ${f1(yy)}`, Rr = (w, yy) => `${f1(cx + w / 2)} ${f1(yy)}`;
    const a = up ? [L(wa, ya), L(wb, yb), Rr(wb, yb), Rr(wa, ya)] : [Rr(wa, ya), Rr(wb, yb), L(wb, yb), L(wa, ya)];
    const c1 = up ? [`${f1(cx - wa * 0.22)} ${f1(m)}`, `${f1(cx - wb * 0.22)} ${f1(m)}`] : [`${f1(cx + wa * 0.22)} ${f1(m)}`, `${f1(cx + wb * 0.22)} ${f1(m)}`];
    const c2 = up ? [`${f1(cx + wb * 0.22)} ${f1(m)}`, `${f1(cx + wa * 0.22)} ${f1(m)}`] : [`${f1(cx - wb * 0.22)} ${f1(m)}`, `${f1(cx - wa * 0.22)} ${f1(m)}`];
    return `M${a[0]}C${c1[0]} ${c1[1]} ${a[1]}L${a[2]}C${c2[0]} ${c2[1]} ${a[3]}Z`;
  }
  function circlePath(cx, cy, r) { return rrPath(cx - r, cy - r, 2 * r, 2 * r, r); }

  function targetRect() {
    const vv = window.visualViewport, H = vv ? vv.height : innerHeight, W = innerWidth, c = coreR();
    const w = Math.min(440, W - 20), roomUp = c.y - 14 - 54, roomDown = H - (c.y + c.h + 14) - 12, above = roomUp >= roomDown;
    const x = clamp(c.x + c.w / 2 - w / 2, 10, W - w - 10);
    const content = panel ? $(".urt-hd", panel).offsetHeight + body.scrollHeight + ($(".urt-in", panel).hidden ? 0 : $(".urt-in", panel).offsetHeight) + 22 : 300;
    const h = clamp(content, 190, Math.min(above ? roomUp : roomDown, 640));
    const y = above ? c.y - 14 - h : c.y + c.h + 14;
    return { x, y, w, h, above };
  }
  function frame(t) {
    raf = 0;
    const dt = Math.min(0.034, (t - (lastT || t)) / 1000) || 0.016; lastT = t;
    // pranvera e qetë (ritmi që kërkoi përdoruesi): k 90, c 17 → pak tejkalim, pa nxitim
    // mbyllja: susta e shuar në mënyrë kritike (pa tejkalim, pa dridhje) dhe pak më e shpejtë se hapja
    const closing = springs.target === 0, nv = !!navB();
    const k = reduced() ? 400 : closing ? 150 : nv ? 210 : 90, c = reduced() ? 40 : closing ? 2 * Math.sqrt(k) : nv ? 27 : 17;
    springs.v += (k * (springs.target - springs.u) - c * springs.v) * dt; springs.u += springs.v * dt;
    if (closing && springs.u < 0) { springs.u = 0; springs.v = 0; }
    if (Math.abs(springs.target - springs.u) < 0.002 && Math.abs(springs.v) < 0.002) { springs.u = springs.target; springs.v = 0; }
    draw();
    if (springs.u !== springs.target || springs.v) raf = requestAnimationFrame(frame);
    else { lastT = 0; if (springs.target === 0) { layer.hidden = true; dot.classList.remove("open"); setState("dormant"); } else layer.classList.add("settled"); }
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  function draw() {
    const u = springs.u, c = coreR();
    const T = P || targetRect(); P = T;
    const up = T.above, edgeNear = up ? T.y + T.h : T.y;
    const cx = c.x + c.w / 2;
    // pika e anës fryhet, nxjerr një kapsulë që derdhet lart/poshtë; gjerësia vjen e para, lartësia pas
    const gw = sm(0.0, 0.55, u), gh = sm(0.12, 0.92, u);
    const startW = 54, startH = 34;
    const w = lerp(startW, T.w, gw), h = Math.max(8, lerp(startH, T.h, gh));
    const x = lerp(clamp(cx - startW / 2, 4, innerWidth - startW - 4), T.x, gw);
    const near = lerp(up ? c.y - 6 : c.y + c.h + 6, edgeNear, sm(0, 0.5, u));
    const y = up ? near - h : near;
    const rad = lerp(startH / 2, 26, sm(0.2, 0.7, u));
    const nk = 1 - sm(0.5, 0.82, u);   // qafa hollohet dhe këputet rreth u≈0.8
    let path = rrPath(x, y, w, h, rad);
    if (nk > 0.02) {
      const bul = 10 * nk, bw = c.w + bul, bx = c.nav ? c.x - bul / 2 : Dp.edge === "l" ? c.x : c.x - bul;
      const ya = up ? c.y + 8 : c.y + c.h - 8, yb = up ? y + h - rad * 0.3 : y + rad * 0.3;
      path += neckPath(clamp(bx + bw / 2, x + rad, x + w - rad), ya, bw * 0.8 * nk + 2, yb, Math.min(w * 0.5, 70) * (0.4 + 0.6 * nk));
      path += rrPath(bx, c.y - 4 * nk, bw, c.h + 8 * nk, bw / 2);
    }
    layer.style.clipPath = layer.style.webkitClipPath = `path('${path}')`;
    // gjatë mbylljes: pa turbullim për çdo kuadër (i rëndë në telefon); përmbajtja zbehet shpejt, forma tërhiqet e lirë
    const closing = springs.target === 0;
    panel.style.cssText = `left:${f1(T.x)}px;top:${f1(T.y)}px;width:${f1(T.w)}px;height:${f1(T.h)}px;filter:${!closing && u < 0.97 && !c.nav ? `blur(${f1(6 * (1 - sm(0.45, 0.97, u)))}px)` : "none"};opacity:${closing ? f1(sm(0.3, 0.8, u)) : 1}`;
  }
  let ro = null;
  UI.open = (seed, acts) => {
    if (!S().on) return;
    if (!conv) newConv();
    open = true; dot.classList.add("open"); dot.setAttribute("aria-expanded", "true");
    layer.hidden = false; layer.classList.remove("settled");
    if (seed) addMsg("a", seed, acts && acts.length ? { acts } : null);
    render();
    P = null; P = targetRect(); springs.target = 1; setState("available"); kick();
    if (!ro) { let q = 0; ro = new MutationObserver(() => { if (!open || q) return; q = requestAnimationFrame(() => { q = 0; const n = targetRect(); if (Math.abs(n.h - P.h) > 2) { P = n; draw(); } }); }); ro.observe(body, { childList: true, subtree: true, characterData: true }); }
    setTimeout(() => { if (open && innerWidth > 600) input.focus(); }, 380);
  };
  UI.close = () => {
    if (!open) return; open = false; dot.setAttribute("aria-expanded", "false");
    if (ctl) ctl.abort();
    layer.classList.remove("settled"); springs.target = 0; setState("closing"); kick(); input.blur();
    if (conv) Conv.save(conv);
  };
  UI.guide = (el) => {
    try { el.scrollIntoView({ block: "center", behavior: reduced() ? "auto" : "smooth" }); } catch (e) { /* */ }
    setTimeout(() => {
      const r = el.getBoundingClientRect(), g = D.createElement("div"); g.className = "urt-guide";
      g.style.cssText = `left:${r.left - 6}px;top:${r.top - 6}px;width:${r.width + 12}px;height:${r.height + 12}px;border-radius:${Math.min(22, r.height / 2 + 6)}px`;
      D.body.appendChild(g); setTimeout(() => g.remove(), 2600);
    }, 450);
  };

  /* ------------------------------------------------------------------ biseda */
  function newConv(temp) { conv = { id: "c" + Date.now().toString(36), t: Date.now(), title: "", msgs: [], temp: !!temp }; }
  function addMsg(r, x, extra) { const m = Object.assign({ r, x, ts: Date.now() }, extra || {}); conv.msgs.push(m); if (r === "u" && !conv.title) conv.title = x.slice(0, 60); return m; }
  // [[hap:#/rruga|Titulli]] nga modeli → kapsulë veprimi, vetëm nëse rruga ekziston në hartë
  function parseActs(x) {
    const acts = [];
    const clean = x.replace(/\[\[hap:(#\/[^|\]]{1,120})\|([^\]]{1,80})\]\]/g, (_, r, t) => { if (Reg.items.some((i) => i.route === r) || /^#\/(kalendari|sherbesa-dites|dita\/(ungjilli|apostulli)|eterit|veprat)/.test(r)) acts.push({ t: t.trim(), go: r }); return ""; });
    return { clean: clean.trim(), acts };
  }
  const para = (x) => esc(x).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, "<br>")}</p>`).join("");
  function render(view) {
    UI.cur = view || "chat";
    $(".urt-hd-s", layer).textContent = view === "set" ? "Cilësimet" : view === "hist" ? "Bisedat" : view === "mem" ? "Kujtesa" : view === "owner" ? "Pronari" : conv && conv.temp ? "Bisedë e përkohshme" : "";
    $(".urt-in", layer).hidden = !!view && view !== "chat";
    if (view === "set") return renderSettings();
    if (view === "hist") return renderHist();
    if (view === "mem") return renderMem();
    if (view === "owner") return renderOwner();
    if (!conv.msgs.length) {
      body.innerHTML = `<div class="urt-a urt-hello"><p>${esc(hello() + named())}.</p><p>Më shkruaj çfarë kërkon: të hap një libër a lutje, të të them festën e ditës, ose të flasim për diçka që të shqetëson.</p></div>`;
      return;
    }
    body.innerHTML = conv.msgs.map((m, i) => m.r === "u"
      ? `<div class="urt-u" data-i="${i}"><p>${esc(m.x)}</p></div>`
      : `<div class="urt-a${m.err ? " err" : ""}" data-i="${i}">${para(m.x)}${m.acts && m.acts.length ? `<div class="urt-acts">${m.acts.map((a, k) => `<button type="button" class="urt-cap" data-i="${i}" data-k="${k}">${esc(a.t)}</button>`).join("")}</div>` : ""}${m.x.length > 40 && !m.err ? `<div class="urt-tools"><button type="button" data-t="copy" data-i="${i}">Kopjo</button><button type="button" data-t="save" data-i="${i}">Ruaj</button>${i === conv.msgs.length - 1 && m.online ? `<button type="button" data-t="again" data-i="${i}">Provo sërish</button>` : ""}</div>` : ""}</div>`).join("");
    body.scrollTop = body.scrollHeight;
  }
  async function send(text, again) {
    text = String(text || "").trim(); if (!text) return;
    if (ctl) ctl.abort();
    if (!again) addMsg("u", text);
    render(); setState("understanding");
    let res = null;
    if (!again) try { res = await local(text, conv); } catch (e) { res = { parts: ["Diçka nuk shkoi me këtë veprim."] }; }
    if (res && !res.pass) {
      setState("executing");
      const m = addMsg("a", res.parts.join("\n\n"), { acts: res.acts || [] });
      if (res.followOffer) m.acts.push(followAct(res.followOffer));
      render(); setState("success"); setTimeout(() => open && setState("available"), 900);
      Conv.save(conv); return;
    }
    // bisedë e thellë → serveri privat
    setState("retrieving");
    const m = addMsg("a", "", { online: true }); render();
    const node = body.lastElementChild; let shown = "";
    const tacts = []; UI.opened = false;
    const r = await online(conv, text, (got) => {
      setState("responding");
      // pa i ndarë fjalët gjatë rrjedhjes: shfaqet deri te hapësira e fundit
      const cut = got.length > shown.length ? got.slice(0, Math.max(got.lastIndexOf(" "), got.lastIndexOf("\n")) + 1) || got : got;
      shown = cut; m.x = cut; node.innerHTML = para(parseActs(cut).clean); body.scrollTop = body.scrollHeight;
    }, tacts);
    if (r.ok) { const p = parseActs(r.text); m.x = p.clean; m.acts = p.acts.concat(tacts); if (res && res.followOffer) m.acts.push(followAct(res.followOffer)); if (UI.opened && innerWidth < 700 && !tacts.length) setTimeout(() => open && UI.close(), 1600); }
    else if (r.why === "stopped") { m.x = (m.x || "") + (m.x ? " …" : "U ndal."); }
    else {
      m.online = false;
      const q = await offlineFathers(text);
      const why = { server: "Për biseda më të thella më duhet lidhja me serverin e Urtësisë, që tani nuk është i arritshëm.", consent: "Për këtë më duhet ta dërgoj kërkesën te shërbimi online i Urtësisë dhe te Google Gemini (niveli falas), i cili mund ta përdorë për përmirësim. Ta lejoj?",
        shume: "Shumë kërkesa brenda pak kohe. Provo pas një minute.", offline: "Tani je pa internet; vazhdoj me atë që mund të bëj brenda aplikacionit.", pair: "Lidhja me serverin e Urtësisë nuk është konfiguruar ende.", kuota: "Kuota falas e sotme për bisedat e thella mbaroi. Nesër rifillon; deri atëherë vazhdoj me aftësitë e aplikacionit.", "pa-celes": "Serveri i Urtësisë nuk ka ende çelësin e modelit.", "pa-model": "Asnjë model falas nuk është i disponueshëm tani.", gabim: "Modeli nuk u përgjigj tani. Provo pak më vonë.", profile: "" }[r.why] || "Nuk arrita të lidhem tani.";
      m.x = why + (q ? `\n\nNdërkohë, një fjalë nga ${q.a}: «${q.t}»` : ""); m.err = !q;
      m.acts = r.why === "consent" ? [{ t: "Po, lejoji", run: async () => { setS({ online: true }); conv.msgs.pop(); render(); setTimeout(() => send(text, true), 50); return null; } }, { t: "Cilësimet", run: async () => { render("set"); return null; } }] : [];
    }
    render(); setState(r.ok ? "success" : "error"); setTimeout(() => open && setState("available"), 1100);
    Conv.save(conv);
  }
  function followAct(f) { return { t: "Më pyet si shkoi", run: async () => (S().follow && Mem.add(f.x, "ngjarje", { due: f.due }) ? "Mirë, do të të pyes." : "Pyetjet pasuese janë të çaktivizuara.") }; }

  function bindPanel() {
    $(".urt-in", layer).addEventListener("submit", (e) => { e.preventDefault(); const v = input.value; input.value = ""; grow(); send(v); });
    const grow = () => { input.style.height = "auto"; input.style.height = Math.min(140, input.scrollHeight) + "px"; };
    input.addEventListener("input", () => { grow(); setState(input.value ? "writing" : "available"); });
    input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && innerWidth > 600) { e.preventDefault(); $(".urt-in", layer).requestSubmit(); } });
    layer.addEventListener("click", async (e) => {
      const b = e.target.closest("button"); if (!b) return;
      const u = b.dataset.u;
      if (u === "close") return UI.close();
      if (u === "new") { if (conv && conv.msgs.length) Conv.save(conv); newConv(); return render(); }
      if (u === "hist") return render(UI.cur === "hist" ? "chat" : "hist");
      if (u === "set") return render(UI.cur === "set" ? "chat" : "set");
      if (b.classList.contains("urt-cap")) {
        const m = conv.msgs[+b.dataset.i], a = m && m.acts && m.acts[+b.dataset.k]; if (!a) return;
        b.classList.add("busy");
        if (a.go) { if (a.pick) conv.lastFound = a.pick; const ok = await verifyGo(a.go); if (!ok) { addMsg("a", "Nuk arrita ta hap.", { err: true }); render(); } else if (innerWidth < 700) UI.close(); return; }
        if (a.run) { m.acts = []; const r = await a.run(); if (r) addMsg("a", r); render(UI.cur === "chat" ? undefined : UI.cur); Conv.save(conv); }
        return;
      }
      const t = b.dataset.t, m = t && conv.msgs[+b.dataset.i];
      if (t === "copy" && m) { try { await navigator.clipboard.writeText(m.x); b.textContent = "U kopjua"; } catch (er) { b.textContent = "S'u kopjua"; } }
      if (t === "save" && m) { const ok = A().like({ id: "urt:" + m.ts, text: m.x.slice(0, 1200), ref: "Urtësia", link: "" }); b.textContent = ok ? "U ruajt" : "S'u ruajt"; }
      if (t === "again" && m) { conv.msgs.pop(); const last = conv.msgs.pop(); render(); if (last) send(last.x); }
      const hs = b.dataset.h;
      if (hs) { const c = Conv.list().find((x) => x.id === hs); if (c) { conv = Object.assign({}, c, { msgs: c.msgs.slice() }); render(); } }
      const hd = b.dataset.hd; if (hd) { Conv.del(hd); render("hist"); }
      const md = b.dataset.md; if (md) { Mem.del(md); render("mem"); }
      const pd = b.dataset.pd; if (pd) { if (b.dataset.sure) { People.del(pd); render("mem"); } else { b.dataset.sure = 1; b.textContent = "Fshi?"; } }
      const sx = b.dataset.s; if (sx) { setS({ [sx]: !S()[sx] }); if (sx === "show") applyShow(); render("set"); }
      const a2 = b.dataset.a;
      if (a2 === "mem") render("mem");
      if (a2 === "temp") { newConv(true); render(); }
      if (a2 === "clear") { if (b.dataset.sure) { Conv.clear(); render("set"); } else { b.dataset.sure = 1; b.textContent = "Kliko sërish për ta fshirë përgjithmonë"; } }
      if (a2 === "reset") { if (b.dataset.sure) { ls.del(K("set")); ls.del(K("pos")); ls.del(K("greet")); render("set"); } else { b.dataset.sure = 1; b.textContent = "Kliko sërish për ta rivendosur"; } }
      if (a2 === "memall") { if (b.dataset.sure) { ls.del(K("mem")); render("mem"); } else { b.dataset.sure = 1; b.textContent = "Kliko sërish: fshihet gjithë kujtesa"; } }
      if (a2 === "owner") render("owner");
      if (a2 === "pair") {
        const url = ($("#urtSrvU", layer).value || "").trim(), key = ($("#urtSrvK", layer).value || "").trim();
        const out = $("#urtSrvR", layer); out.textContent = "Po provoj…";
        try {
          const r = await fetch(url.replace(/\/$/, "") + "/health", { headers: { "x-urt-key": key } }); const j = await r.json();
          if (j.paired) { ls.set("server", { url, key }); out.textContent = `U lidh. Gemini: ${j.gemini ? "po" : "jo"} · modeli: ${j.model || "zgjidhet në bisedën e parë"} · sot: ${j.today}/${j.cap} · pjesë të indeksuara: ${(j.index && j.index.pjese) || 0}`; }
          else out.textContent = "Serveri u gjet, por kodi i çiftimit nuk përputhet.";
        } catch (er) { out.textContent = "Serveri nuk u arrit."; }
      }
    });
    D.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) UI.close(); });
  }
  function row(k, t, sub) { const on = !!S()[k]; return `<button type="button" class="urt-row" data-s="${k}" role="switch" aria-checked="${on}"><span><b>${t}</b>${sub ? `<small>${sub}</small>` : ""}</span><i class="urt-sw${on ? " on" : ""}"></i></button>`; }
  function renderSettings() {
    const s = S();
    body.innerHTML = `<div class="urt-set">
      ${row("on", "Aktivizo Urtësinë")}${row("show", "Shfaq Urtësinë në ekran")}
      ${row("mem", "Kujtesa personale", "Vetëm ato që i kërkon vetë të ruhen")}${row("hist", "Ruaj historikun e bisedave")}
      ${row("greet", "Përshëndetje të personalizuara")}${row("follow", "Rikthime në bisedat e mëparshme")}
      ${row("suggest", "Sugjerime inteligjente")}${row("remind", "Kujtesa dhe njoftime")}
      ${row("online", "Urtësia online", "Bisedat dhe kërkesat e lira dërgohen te shërbimi i Urtësisë dhe te Google Gemini (niveli falas), i cili mund t'i përdorë për përmirësim. Mos shkruaj aty të dhëna shumë personale.")}
      <p class="urt-note">Orari i qetësisë: ${String(s.qFrom).padStart(2, "0")}:00–${String(s.qTo).padStart(2, "0")}:00</p>
      <div class="urt-btns"><button type="button" data-a="mem">Menaxho kujtesën</button><button type="button" data-a="temp">Bisedë pa u ruajtur</button>
      <button type="button" data-a="clear">Fshi historikun</button><button type="button" data-a="reset">Rivendos personalizimin</button>${A() && A().author() ? `<button type="button" data-a="owner">Pronari</button>` : ""}</div></div>`;
  }
  function renderHist() {
    const L = Conv.list();
    body.innerHTML = L.length ? `<div class="urt-list">${L.map((c) => `<div class="urt-li"><button type="button" data-h="${c.id}"><b>${esc(c.title || "Bisedë")}</b><small>${new Date(c.t).toLocaleDateString("sq-AL", { day: "numeric", month: "long" })}</small></button><button type="button" class="urt-x" data-hd="${c.id}" aria-label="Fshi">×</button></div>`).join("")}</div>` : `<p class="urt-note">Nuk ka biseda të ruajtura.</p>`;
  }
  function renderMem() {
    const L = Mem.all(), PP = People.all();
    const ppl = PP.length ? `<h4 class="urt-sub">Njerëzit e mi</h4><div class="urt-list">${PP.map((x) => `<div class="urt-li"><span><b>${esc(x.emri)}${x.lidhja ? " · " + esc(x.lidhja) : ""}</b><small>${[x.ditelindja ? "Ditëlindja " + mdTxt(x.ditelindja) : "", x.dita_emrit ? "Dita e emrit " + mdTxt(x.dita_emrit) : ""].filter(Boolean).join(" · ") || "Pa data"}</small></span><button type="button" class="urt-x" data-pd="${x.id}" aria-label="Fshi">×</button></div>`).join("")}</div>` : "";
    body.innerHTML = (L.length ? `<div class="urt-list">${L.slice().reverse().map((m) => `<div class="urt-li"><span><b>${esc(m.x)}</b><small>${m.kind === "kujtese" && m.due ? "Kujtesë · " + new Date(m.due).toLocaleString("sq-AL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : m.kind === "ngjarje" ? "Pyetje pasuese" : "E ruajtur nga ti"}</small></span><button type="button" class="urt-x" data-md="${m.id}" aria-label="Fshi">×</button></div>`).join("")}</div>
      <div class="urt-btns"><button type="button" data-a="memall">Fshi gjithë kujtesën</button></div>` : `<p class="urt-note">Kujtesa është bosh. Shkruaj «mbaj mend që…» kur do të ruash diçka.</p>`) + ppl;
  }
  function renderOwner() {
    const sv = srv();
    body.innerHTML = `<div class="urt-set"><p class="urt-note">Lidhja me serverin privat të Urtësisë (vetëm për pronarin).</p>
      <label class="urt-f">Adresa<input id="urtSrvU" inputmode="url" value="${esc(sv.url)}" placeholder="https://…"></label>
      <label class="urt-f">Kodi i çiftimit<input id="urtSrvK" value="" placeholder="${sv.key ? "i ruajtur" : ""}" autocomplete="off"></label>
      <div class="urt-btns"><button type="button" data-a="pair">Lidh dhe provo</button></div><p class="urt-note" id="urtSrvR"></p></div>`;
  }

  /* ------------------------------------------------------------------ iniciativa (me leje, me kufij, pa ndërhyrë) */
  function proactive() {
    const s = S(); if (!s.on || !s.show || open || quiet() || CALM.test(route()) || PRIVATE.test(route()) || D.querySelector(".sheet:not([hidden]), #musicSheet:not([hidden])")) return;
    const now = Date.now(), L = Mem.all(), lines = [];
    const due = L.filter((m) => m.due && m.due <= now && !m.done);
    due.forEach((m) => {
      if (m.kind === "kujtese" && s.remind) lines.push(`Më kërkove të ta kujtoj: ${m.x}.`);
      if (m.kind === "ngjarje" && s.follow) lines.push(`Më tregove: «${m.x}». Nëse dëshiron, më trego si shkoi.`);
      Mem.upd(m.id, { done: true, kind: m.kind === "kujtese" ? "kujtese-e-kryer" : m.kind });
    });
    const g = ls.get(K("greet"), 0), wish = [];
    if (!lines.length && (!s.greet || now - g < 6 * 3600e3)) return;
    (async () => {
      if (s.greet && now - g >= 6 * 3600e3) {
        let d = null; try { d = await A().day(0); } catch (e) { /* */ }
        const bd = L.find((m) => m.kind === "ditelindje");
        const md = new Date().toISOString().slice(5, 10);
        const head = `${hello()}${named()}.`;
        if (bd && bd.md === md) lines.unshift("Gëzuar ditëlindjen!");
        People.all().forEach((x) => {
          const who = x.emri + (x.lidhja ? ` (${x.lidhja})` : "");
          if (x.ditelindja === md) { lines.push(`Sot është ditëlindja e ${who}.`); wish.push({ t: `Uro ${x.emri}`, run: async () => { setTimeout(() => send(`Më ndihmo të shkruaj një urim të shkurtër e të ngrohtë për ditëlindjen e ${who}.`), 30); return null; } }); }
          if (x.dita_emrit === md) { lines.push(`Sot është dita e emrit e ${who}.`); wish.push({ t: `Uro ${x.emri}`, run: async () => { setTimeout(() => send(`Më ndihmo të shkruaj një urim të shkurtër për ditën e emrit të ${who}.`), 30); return null; } }); }
        });
        if (d && d.feast) lines.push(`Sot kremtojmë: ${d.feast}.`);
        lines.unshift(head);
        ls.set(K("greet"), now);
      }
      if (lines.length < 2 && !due.length) return;   // vetëm «mirëmbrëma» pa asgjë tjetër → nuk ndërhyn
      bubble(lines.join(" "), wish);
    })();
  }
  function bubble(text, acts) {
    if (!dot || open) return;
    const b = D.createElement("button"); b.type = "button"; b.className = "urt-bub"; b.textContent = text;
    const c = coreR(), above = c.y > innerHeight * 0.4, w = Math.min(300, innerWidth - 24), cx = c.x + c.w / 2;
    const left = clamp(cx - w / 2, 12, innerWidth - w - 12);
    b.style.cssText = `left:${left}px;${above ? `bottom:${innerHeight - c.y + 10}px` : `top:${c.y + c.h + 10}px`};width:${w}px;--ox:${f1(cx - left)}px`;
    b.dataset.side = above ? "up" : "down";
    D.body.appendChild(b); setState("greeting");
    requestAnimationFrame(() => b.classList.add("in"));
    const done = () => { b.classList.remove("in"); b.classList.add("out"); setTimeout(() => b.remove(), 700); if (!open) setState("dormant"); };
    b.addEventListener("click", () => { done(); newConv(); UI.open(text, acts); });
    setTimeout(done, 11000);
  }

  /* ------------------------------------------------------------------ cilësimet e aplikacionit: hyrja te Urtësia */
  function settingsEntry() {
    if (!/^#\/cilesimet/.test(route()) || D.querySelector(".urt-entry")) return;
    const host = D.querySelector(".pane-list .page-head, .pane-main .page-head"); if (!host) return;
    const a = D.createElement("button"); a.type = "button"; a.className = "urt-entry";
    a.innerHTML = `<i class="urt-core"></i><span><b>Urtësia</b><small>Cilësimet, kujtesa dhe historiku</small></span>`;
    a.addEventListener("click", () => { setS({ on: true }); applyShow(true); UI.open(); render("set"); });
    host.insertAdjacentElement("afterend", a);
  }

  // motori V8 e njeh butonin si kontroll pluskues; vendin e tij (mbi Pëlqej te Kreu, larg pengesave) e mban place()
  function floatReg(on) {
    if (on && !unfloat && window.FluidHost && FluidHost.registerFloating) unfloat = FluidHost.registerFloating(dot, { id: "urtesia", kind: "utility" });
    else if (!on && unfloat) { unfloat(); unfloat = null; }
  }
  const inNav = () => !!D.querySelector(".nav-btn[data-urt]");
  function applyShow(force) { if (!dot) return; const s = S(); dot.hidden = inNav() || !(s.on && (s.show || force)); floatReg(!dot.hidden); if (!dot.hidden) place(true); }

  function onRoute() {
    if (open && innerWidth < 700) UI.close();
    setTimeout(() => { place(); Reg.harvest(); trackRead(); settingsEntry(); }, 650);
  }
  function setProfile(id) {
    if (ctl) ctl.abort();
    if (conv) Conv.save(conv);
    conv = null; if (open) UI.close();
    const pr = A().profile(); pid = id || pr.id; pname = pr.name || "";
    applyShow(); place(true);
  }

  let started = false;
  function start() {
    if (started) return;
    if (!A()) return setTimeout(start, 300);
    if (!D.documentElement.classList.contains("urt-on")) return;   // e fshehtë derisa të hapet (autori ose 10 prekje te «Kreu»)
    started = true;
    const pr = A().profile(); pid = pr.id; pname = pr.name || "";
    build(); applyShow(); Reg.build();
    A().onProfile(setProfile);
    // kur ndizet/fiket muzika ose radioja, vendi rimatet (disku dhe radioja nuk mbulohen kurrë)
    try { window.Music && Music.onChange(() => setTimeout(() => place(), 350)); } catch (e) { /* */ }
    try { window.Radio && Radio.onChange(() => setTimeout(() => place(), 350)); } catch (e) { /* */ }
    addEventListener("hashchange", onRoute);
    addEventListener("resize", () => { if (open) { P = targetRect(); draw(); } else place(true); });
    if (window.visualViewport) visualViewport.addEventListener("resize", () => { if (open) { P = targetRect(); draw(); } });
    let st = 0; D.addEventListener("scroll", () => { clearTimeout(st); st = setTimeout(() => place(), 420); }, { capture: true, passive: true });
    onRoute();
    setTimeout(proactive, 4500);
    setInterval(proactive, 5 * 60e3);
    setInterval(recheck, 3000);
  }
  // butoni në shirit: paneli lind prej tij; kur Urtësia s'është ndezur ende, prekja e ndez (zgjedhje e qartë e përdoruesit)
  const openFrom = (el) => {
    if (!dot) return;
    if (open) { UI.close(); return; }
    if (!S().on) setS({ on: true });
    UI.open();
  };
  window.Urtesia = { unlock: () => { if (!started) start(); }, openFrom, open: () => UI.open(), close: () => UI.close(), send: (t) => { UI.open(); return send(t); }, fathers: (q, k) => Fathers.search(q, k), get state() { return state; } };
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", () => setTimeout(start, 1200)); else setTimeout(start, 1200);
})();
