/* Leximet e ditës sipas Tipikosë: Apostulli (me Paravargun) dhe Ungjilli.
   Tipikoja jep referencat; teksti merret vetëm nga Apostulli dhe Ungjilli i KOASh në data/.
   Asnjë lexim nuk shpiket: kur nuk gjendet teksti, kthehet vetëm referenca. */
(function (root) {
  "use strict";
  const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
  const ORD = { nje: 1, pare: 1, "1-re": 1, dy: 2, dyte: 2, tre: 3, trete: 3, kater: 4, katert: 4, pese: 5, peste: 5, gjashte: 6, shtate: 7, tete: 8, nente: 9 };
  const TEEN = { nje: 11, dy: 12, tre: 13, kater: 14, pese: 15, gjashte: 16, shtate: 17, tete: 18, nente: 19 };
  // «shenjtit» s'është e enjte, «martirit» s'është e martë
  const WD = [[/diel/, 0], [/\bhen/, 1], [/\bmart(?:e|en|es|a)?\b/, 2], [/merkur/, 3], [/\benjt/, 4], [/premt/, 5], [/shtun/, 6]];
  const MONTHS = ["janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nentor", "dhjetor"];

  function weekday(t) { for (const [r, n] of WD) if (r.test(t)) return n; return -1; }
  // numri i javës nga titujt e KOASh («Të Hënën e Javës së Njëzetë e Katërt», «Të Dielën e Tetë»)
  function weekNum(t) {
    const d = t.match(/(\d+)\s*-?\s*(?:te|t|re|rë)?\b/);
    if (d) return +d[1];
    let m = t.match(/\b(njezete?|tridhjete|dyzete?)\b(?:\s+e\s+(\w+))?/);
    if (m) return (m[1].startsWith("njezet") ? 20 : m[1].startsWith("tri") ? 30 : 40) + (m[2] && ORD[m[2]] ? ORD[m[2]] : 0);
    m = t.match(/\b(nje|dy|tre|kater|pese|gjashte|shtate|tete|nente)mbedhjete\b/);
    if (m) return TEEN[m[1]];
    if (/\bdhjete\b/.test(t)) return 10;
    const w = t.split(/[^a-z0-9-]+/).find((x) => ORD[x]);
    return w ? ORD[w] : -1;
  }

  // libri: çelës i përbashkët për Tipikonë («1 Kor.») dhe KOASh («Nga Letra e parë e Pavlit për Korinthianët»)
  function ordOf(t) { return /\b(pare|1)\b/.test(t) ? 1 : /\b(dyte|2)\b/.test(t) ? 2 : /\b(trete|3)\b/.test(t) ? 3 : 0; }
  function bookOfData(ref) {
    const t = norm(ref).replace(/\s\d+\s*[:.,-].*$/, "");
    const o = ordOf(t);
    if (/veprat/.test(t)) return "ACT";
    if (/romak/.test(t)) return "ROM";
    if (/korinth/.test(t)) return o + "CO";
    if (/galat/.test(t)) return "GAL";
    if (/efes/.test(t)) return "EPH";
    if (/fil(?:e|i)mon/.test(t)) return "PHM";
    if (/filip/.test(t)) return "PHP";
    if (/kolos/.test(t)) return "COL";
    if (/thesal/.test(t)) return o + "TH";
    if (/timoth/.test(t)) return o + "TI";
    if (/\btit/.test(t)) return "TIT";
    if (/hebrenj/.test(t)) return "HEB";
    if (/jakov/.test(t)) return "JAS";
    if (/petro/.test(t)) return o + "PE";
    if (/judh|juda/.test(t)) return "JUD";
    if (/joan/.test(t)) return /letr|katholik/.test(t) ? (o || 1) + "JN" : "JHN";
    if (/matthe/.test(t)) return "MAT";
    if (/markut/.test(t)) return "MRK";
    if (/llukai/.test(t)) return "LUK";
    return "";
  }
  const ABBR = [[/^vep/, "ACT"], [/^rom/, "ROM"], [/^kor/, "CO"], [/^gal/, "GAL"], [/^efe?s?/, "EPH"], [/^fil(?:e|i)m/, "PHM"], [/^fil/, "PHP"], [/^kol/, "COL"],
    [/^th?es/, "TH"], [/^tim/, "TI"], [/^tit/, "TIT"], [/^heb/, "HEB"], [/^jak/, "JAS"], [/^pj?et/, "PE"], [/^jud/, "JUD"], [/^(jn|gjn|joan)/, "JN"],
    [/^(mt|math)/, "MAT"], [/^(mk|mrk|mark)/, "MRK"], [/^(llk|lk|lluk)/, "LUK"]];
  const ONE_CH = { JUD: 1, "2JN": 1, "3JN": 1, PHM: 1 };
  // «(më 8 nëntor – Llk. 10:16-21)» → { book: "LUK", c: 10, v: 16, raw: "Llk. 10:16-21", date }
  function parseRef(par, gospel) {
    const s = par.replace(/\s+/g, " ");
    const re = /(?:^|[\s(–-])([1-3])?\s?([A-ZÇË][a-zçë]{0,6})\.?\s*:?\s*(\d+)(?:\s*[:.]\s*(\d+))?([^()]*)$/;
    let m = null, rest = s;
    // referenca është zakonisht pjesa e fundit pas «–» ose «-»
    for (const part of [s.split(/\s[–-]\s/).pop(), s]) { m = part.match(re); if (m) { rest = part; break; } }
    if (!m) return null;
    const ab = norm(m[2]);
    const hit = ABBR.find(([r]) => r.test(ab));
    if (!hit) return null;
    let book = hit[1];
    if (book === "CO" || book === "TH" || book === "TI" || book === "PE") book = (m[1] || "1") + book;
    if (book === "JN") book = m[1] ? m[1] + "JN" : gospel ? "JHN" : "1JN";
    let c = +m[3], v = m[4] != null ? +m[4] : null;
    if (v == null && ONE_CH[book]) { v = c; c = 1; }
    const raw = rest.slice(rest.indexOf(m[2]) - (m[1] ? m[1].length + 1 : 0)).replace(/^\s+/, "");
    const dm = norm(s).match(/(\d{1,2})\s+(janar|shkurt|mars|prill|maj|qershor|korrik|gusht|shtator|tetor|nentor|nentnor|nëtnor|netnor|dhjetor)/);
    return { book, c, v, end: endOf(raw), raw: raw.trim(), date: dm ? { d: +dm[1], m: Math.max(MONTHS.indexOf(dm[2].replace(/^n\w*n\w*r$/, "nentor")), 0) + 1 } : null };
  }
  function startOf(ref) {
    const m = String(ref || "").match(/(\d+)\s*:\s*(\d+)/);
    if (m) return { c: +m[1], v: +m[2] };
    const one = String(ref || "").match(/\s(\d+)\s*-\s*\d+\s*$/);
    return one ? { c: 1, v: +one[1] } : null;
  }

  // indeksi i leximeve KOASh
  function index(book) {
    if (!book || book._lx) return book && book._lx;
    const items = [];
    (book.sections || []).forEach((s, si) => (s.items || []).forEach((it, ii) => {
      if (!it.v || !it.v.length) return;
      const st = startOf(it.ref);
      items.push({ it, s: s.title, si, ii, book: bookOfData(it.ref) || bookOfData(s.title), st, t: norm(it.title), sec: norm(s.title) });
    }));
    Object.defineProperty(book, "_lx", { value: items, enumerable: false });
    return items;
  }
  // «Shih leximin e: Të Dielën e Dhjetë» → leximi që tregon
  function follow(items, x) {
    if (!/^shih leximin/i.test(x.it.ref || "")) return x;
    const want = norm(x.it.ref.split(":").slice(1).join(":"));
    const wd = weekday(want), wn = weekNum(want);
    return items.find((y) => y !== x && !/^shih/i.test(y.it.ref || "") && weekday(y.t) === wd && weekNum(y.t) === wn) || null;
  }

  // fillimi i Ungjillit të së dielave (Lektionari i përbashkët orthodhoks) — vetëm për të gjetur numrin e së dielës
  const SUN = {
    MAT: [null, [10, 32], [4, 18], [6, 22], [8, 5], [8, 28], [9, 1], [9, 27], [14, 14], [14, 22], [17, 14], [18, 23], [19, 16], [21, 33], [22, 2], [22, 35], [25, 14], [15, 21]],
    LUK: [null, [5, 1], [6, 31], [7, 11], [8, 5], [16, 19], [8, 26], [8, 41], [10, 25], [12, 16], [13, 10], [14, 16], [17, 12], [18, 18], [18, 35], [19, 1]],
  };
  function find(items, ref, desc, day, gospel) {
    if (!items) return null;
    const ok = (x) => x && !/^shih/i.test(x.it.ref || "") ? x : x ? follow(items, x) : null;
    // 1) libri + kapitulli:vargu i fillimit
    if (ref && ref.v != null) {
      const hits = items.filter((x) => x.book === ref.book && x.st && x.st.c === ref.c && x.st.v === ref.v);
      if (hits.length) {
        const h = ok(hits.find((x) => x.it.pre && x.it.pre.some((p) => p.trim())) || hits[0]);
        // fundi ndryshon? provo leximin e ditës së javës me të njëjtin fund (gabim shkrimi në referencë)
        // ose leximi i ditës së javës që s'ka vargje te titulli (p.sh. e Diela e të Gjithë Shenjtorëve, jo 4 shtatori me të njëjtin fillim)
        if (h && ref.end != null && endOf(h.it.ref) !== ref.end) { const w = byWeek(items, ref, desc); if (w && (endOf(w.it.ref) === ref.end || !w.st || (w.st.c === ref.c && w.st.v === ref.v))) return ok(w); }
        return h;
      }
    }
    // 2) leximi i ditës së muajit (shenjtorët, të kremtet)
    const dd = (ref && ref.date) || day;
    if (dd) {
      const tag = new RegExp("^" + dd.d + " " + MONTHS[dd.m - 1].slice(0, 4));
      // edhe vargu i fillimit duhet të përputhet: 5 shtatori (Mt. 23:29) s'është leximi i së shtunës (Mt. 23:1)
      const hits = items.filter((x) => tag.test(x.t) && (!ref || !x.book || x.book === ref.book) && (!ref || !x.st || ref.v == null || (x.st.c === ref.c && x.st.v === ref.v)));
      const lit = hits.find((x) => /liturgji/.test(x.t)) || hits.find((x) => !/mengjesor/.test(x.t));
      // titulli i ditës pa vargje s'mund të verifikohet: kur Tipikoja jep leximin e ditës së javës, ai ka përparësi (6 korrik ≠ Shën Asti)
      if (lit) { const w = !lit.st && byWeek(items, ref, desc); return ok(w || lit); }
    }
    const w = byWeek(items, ref, desc);
    return w ? ok(w) : null;
  }
  const endOf = (r) => { const m = String(r || "").match(/(\d+)\D*$/); return m ? +m[1] : null; };
  // pa referencën biblike («Jn. 3:22-33») dhe pa datat («13 nëntor»): numrat e tyre s'janë numra jave
  const REF_TAIL = /(?:^|[\s(–-])(?:[1-3]\s?)?[A-ZÇË][a-zçë]{0,6}\.?\s*:?\s*\d+(?:\s*[:.]\s*-?\s*\d+)?[^()]*$/;
  const DATE_RE = /\b\d{1,2}\s+(?:janar|shkurt|mars|prill|maj|qershor|korrik|gusht|shtator|tetor|nentor|dhjetor)\b/g;
  function byWeek(items, ref, desc) {
    // 3) dita e javës + numri i javës brenda ciklit
    const d = norm(String(desc || "").replace(REF_TAIL, "")).replace(DATE_RE, " ");
    const wd = weekday(d);
    let wn = weekNum(d);
    // të dielat: numri i së dielës sipas referencës (Tipikoja mund ta zhvendosë ciklin)
    if (wd === 0 && ref && ref.v != null && SUN[ref.book]) {
      const k = SUN[ref.book].findIndex((r) => r && r[0] === ref.c && Math.abs(r[1] - ref.v) <= 1);
      if (k > 0) wn = k;
    }
    // Java e Ndritshme: «e Mërkurën e Ndritshme» (Ungjilli), «E Mërkura e Thomait» (Apostulli)
    if (wd > 0 && /ndritshm/.test(d)) {
      const b = items.find((x) => weekday(x.t) === wd && /ndritshm|\be thomait\b/.test(x.t) && !/^shih/i.test(x.it.ref || "") && (!ref || !x.book || x.book === ref.book));
      if (b) return b;
    }
    // «i së dielës para Lartësimit», «i së shtunës pas Theofanisë»: titulli i librit me të njëjtin emër
    const nm = d.match(/\b(dieles|shtunes)\s+(para|pas)\s+(?:se\s+|te\s+)?(theofanis|lartesimit)/);
    if (nm) {
      const t = new RegExp("\\b" + (nm[1] === "dieles" ? "dielen" : "shtunen") + "\\s+" + nm[2] + "\\s+(?:se\\s+|te\\s+)?" + nm[3]);
      const b = items.find((x) => t.test(x.t) && !/^shih/i.test(x.it.ref || "") && (!ref || !x.book || x.book === ref.book));
      if (b) return b;
    }
    // Java e Djathëngrënies: «i së martës së të Lidhurit të Djathit»
    if (wd >= 0 && /djath/.test(d)) {
      const b = items.find((x) => weekday(x.t) === wd && /djath/.test(x.t) && !/^shih/i.test(x.it.ref || "") && (!ref || !x.book || x.book === ref.book));
      if (b) return b;
    }
    if (wd >= 0 && wn > 0) {
      const cyc = /lluka/.test(d) ? /llukait/ : /matthe/.test(d) ? /matthe/ : /joan/.test(d) ? /joan/ : /markut/.test(d) ? /markut/ : /vepra/.test(d) ? /vepra/ : /letra/.test(d) ? /periudha/ : null;
      // java e Kreshmës numërohet më vete: «e diela e 3-të e Kreshmës» s'është «e diela e 3-të» e Pashkës
      const lent = /kreshm/.test(d);
      // (e hëna dhe e marta e javës së 1-rë të Llukait janë te kapitulli i Mattheut në libër)
      const pool = items.filter((x) => (!cyc || cyc.test(x.sec) || (ref && x.book && x.book === ref.book && cyc.test(norm(x.it.ref || "")))) && (!ref || !x.book || x.book === ref.book) && /kreshm/.test(x.t) === lent);
      return pool.find((x) => weekday(x.t) === wd && weekNum(x.t) === wn) || null;
    }
    return null;
  }

  // Paravargjet e javës (Apostulli · «Paravargjet e Apostullit»)
  const TONES = [/tingulli i\b/, /tingulli ii\b/, /tingulli iii\b/, /tingulli iv\b/, /terthor i te parit|terthor i\b/, /terthor i te dytit|terthor ii\b/, /rende/, /terthor i te katertit|terthor iv\b/];
  function toneOf(text) {
    const t = norm(text).replace(/\bting\.\s*/g, "tingulli ").replace(/\btert(?:h)?\.\s*/g, "terthor ").match(/tingulli\s+(terthor\s+(?:i te \w+|iv|iii|ii|i)|(?:i\s+)?rende|iv|iii|ii|i)\b/);
    if (!t) return -1;
    const w = t[1];
    if (/terthor/.test(w)) return /katert|iv/.test(w) ? 7 : /dyt|ii/.test(w) ? 5 : 4;
    if (/rende/.test(w)) return 6;
    return { i: 0, ii: 1, iii: 2, iv: 3 }[w];
  }
  function weekProkeimenon(ap, wd, tone) {
    const sec = (ap.sections || []).find((s) => /paravargjet/i.test(s.title));
    if (!sec) return null;
    if (wd === 0) {
      const sun = sec.items.find((x) => /diel/i.test(norm(x.title)));
      if (!sun || tone < 0) return null;
      const lines = sun.v.map((l) => l.replace(/^\(N[eë]qoft[eë]se nuk ka t[eë] kremte\)\s*/, ""));
      const out = [];
      let on = false;
      for (const l of lines) {
        const head = /^Paravargu/.test(l);
        if (head) { if (on) break; on = toneOf(l) === tone; }
        if (on) {
          const m = l.match(/^(Paravargu[^)]*\))\s*(.+)$/);
          if (m) out.push(m[1], m[2]); else out.push(l);
        }
      }
      return out.length ? out : null;
    }
    const it = sec.items.find((x) => weekday(norm(x.title)) === wd);
    return it && it.v.length ? it.v.slice() : null;
  }

  // vetëm rreshtat e paravargut: pa tituj me shkronja të mëdha («E SHTUNA E JAVËS…») dhe pa udhëzime («Në data e këtij muaji…»)
  const goodPre = (pre) => {
    let L = (pre || []).map((p) => String(p || "").trim()).filter((p) => p && !/^[A-ZËÇ\s.]{8,}$/.test(p) && !/^paravargu i dites\.?$/.test(norm(p)));
    const k = L.findIndex((p) => /^Paravarg/i.test(p));
    if (k > 0) L = L.slice(k);                       // pa udhëzimin para tij («Në data e këtij muaji…»)
    L = L.filter((p) => !/^Në data /.test(p));
    return L.length ? L : null;
  };
  // leximi i të shtunës/të dielës së veçantë kur referenca e Tipikosë ka gabim shkrimi («11:2426», «3:134:5»)
  const SPEC_TEXT = [
    [/shtun\w* (?:para|perpara) (?:theofanis|epifanis)/, /shtunen perpara epifanis/],
    [/shtun\w* (?:se |e )?ndritshme/, /shtuna e thomait/],
    [/diel\w* (?:i|e pare) (?:te |e )?kreshm/, /dielen e pare te kreshm/],
  ];
  // ---------- Paravargu dhe vargu i Apostullit ----------
  // Data e çdo zëri te kapitujt e muajve (në libër data nuk është shkruar te titulli); 0 = ditë e lëvizshme ose shënim.
  const ZERAT = {
    9: [1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 13, 0, 0, 14, 15, 0, 0, 16, 20, 23, 24, 26, 27, 28, 29, 30],
    10: [1, 1, 2, 3, 6, 7, 8, 9, 11, 0, 12, 13, 14, 15, 17, 18, 19, 20, 20, 21, 22, 22, 23, 24, 25, 26],
    11: [1, 3, 4, 5, 6, 7, 8, 9, 9, 10, 11, 12, 13, 14, 15, 16, 17, 21, 22, 24, 25, 26, 29, 30],
    12: [1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 0, 12, 13, 13, 14, 15, 17, 20, 22, 0, 0, 24, 24, 24, 24, 24, 25, 26, 27, 29, 0, 0, 0, 0],
    1: [1, 2, 4, 5, 5, 5, 0, 6, 7, 9, 11, 0, 0, 14, 16, 17, 18, 20, 21, 22, 24, 25, 28, 29, 30],
    2: [1, 2, 3, 6, 8, 9, 10, 11, 17, 23, 24],
    3: [9, 25, 30],
    4: [1, 23, 25, 29, 30],
    5: [1, 2, 7, 8, 9, 10, 11, 15, 21, 24, 25, 26, 29],
    6: [8, 11, 12, 17, 19, 24, 25, 27, 28, 29, 30],
    7: [4, 8, 9, 11, 0, 14, 15, 17, 20, 21, 22, 24, 25, 26, 26, 28, 31],
    8: [1, 2, 3, 5, 6, 9, 10, 13, 15, 16, 18, 20, 25, 26, 27, 27, 28, 29],
  };
  // i njëjti shenjtor me të njëjtin lexim, kur paravargun libri e ka te dita tjetër e tij (Shën Efimia)
  const NJESOJ = { "7-11": [16, 9] };
  // Triodi dhe Pentikostari: zëri i librit sipas largësisë nga Pashka
  const LEVIZ = {
    "-70": /tagrambledhesit/, "-63": /plangprishesit/, "-57": /^e shtuna e javes se tridhjete e peste$/, "-56": /lidhurit te mishit/, "-50": /shtunen e djathngrenies/, "-49": /diela e djathngrenies/,
    "-43": /shtunen e javes se pare te kreshm/, "-42": /dielen e pare te kreshm/, "-36": /shtunen e javes se dyte te kreshm/, "-35": /dielen e javes se dyte te kreshm/, "-29": /shtunen e javes se trete te kreshm/, "-28": /dielen e trete te kreshm/,
    "-22": /shtunen e javes se katert te kreshm/, "-21": /dielen e katert te kreshm/, "-15": /akathistit/, "-14": /dielen e peste te kreshm/, "-8": /drejtit llazar/, "-7": /dielen e dafinave/,
    "0": /dielen e shenjte dhe te madhe te pashkes/, "1": /hena e thomait/, "2": /marta e thomait/, "3": /merkura e thomait/, "4": /enjtja e thomait/, "5": /premtja e thomait/, "6": /shtuna e thomait/, "7": /diela e thomait/,
    "14": /diela e trete e miropruresev/, "21": /paralizuarit/, "24": /mesopentikostise/, "28": /samaritanes/, "35": /verberit/, "39": /analipsit/, "42": /diela e shtate e eterve/, "48": /^e shtuna e javes se shtate$/, "49": /pendikostise/,
    "50": /hena e shpirtit te shenjte/, "51": /^e marta e javes se pare$/, "56": /gjithe shenjtoreve/,
  };
  // rreshtat e zërit → [titulli, paravargu, «Varg: …»]
  function prokLines(L) {
    if (!L || !L.length) return null;
    let head = L[0].slice(Math.max(L[0].search(/Paravarg/i), 0)), rest = L.slice(1);
    const h = /^(Paravarg[^()]*\([^)]*\))\s*(\S.*)$/.exec(head);
    if (h) { head = h[1]; rest = [h[2], ...rest]; }
    // rreshti që nis me shkronjë të vogël është vazhdim i atij para tij
    rest = rest.reduce((o, l) => { if (o.length && /^\p{Ll}/u.test(l)) o[o.length - 1] += " " + l; else o.push(l); return o; }, []);
    if (!rest.length) return null;
    const cut = rest.join(" ").search(/\s*\bVarg(?:u)?\s*:\s*/);
    let p, v;
    if (cut >= 0) { const t = rest.join(" "); p = t.slice(0, cut); v = t.slice(cut).replace(/^\s*Varg(?:u)?\s*:\s*/, ""); }
    else if (rest.length > 1) { p = rest[0]; v = rest.slice(1).join(" "); }
    else {
      const m = /^(.+?[.!?])\s+(\p{Lu}.*)$/u.exec(rest[0]) || /^(.+?),?\s+((?:Dëgjo|Qiej|Ç'shpagim|Bekoni)\s?.*)$/.exec(rest[0]);
      p = m ? m[1] : rest[0]; v = m ? m[2] : "";
    }
    p = p.trim().replace(/,$/, ""); if (!/[.!?]$/.test(p)) p += ".";
    return v.trim() ? [head.trim(), p, "Varg: " + v.trim()] : [head.trim(), p];
  }
  // paravargu i vetë zërit: te «pre», ose te teksti kur zëri ka vetëm paravargun
  const ownPre = (it) => it ? prokLines(goodPre(it.pre)) || (/^paravarg/i.test(it.ref || "") ? prokLines(goodPre(it.v)) : null) : null;
  const muaji = (ap, m) => (ap.sections || []).find((x) => norm(x.title) === "muaji " + MONTHS[m - 1]);
  function zerat(ap, d, m) {
    const s = muaji(ap, m), z = ZERAT[m];
    return s && z && s.items.length === z.length ? s.items.filter((x, i) => z[i] === d) : [];
  }
  function zeriLevizshem(ap, rx) {
    for (const s of ap.sections || []) if (!/^(?:muaji|paravargjet)/.test(norm(s.title))) for (const it of s.items || []) if (rx.test(norm(it.title)) && ownPre(it)) return ownPre(it);
    return null;
  }
  // dita para datës kur Pashka e këtij viti është ende larg: java llogaritet nga Pashka e vitit të kaluar
  const pashkaOff = (date) => Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12) - pascha(date.getFullYear())) / 864e5);
  function toneSunday(date) {
    let o = pashkaOff(date);
    if (o < 0) o = Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12) - pascha(date.getFullYear() - 1)) / 864e5);
    return o < 7 ? -1 : (Math.floor(o / 7) - 1) % 8;
  }
  // të dielat dhe të shtunat e lidhura me një datë («Nëse data … bie të Dielë ose të Dielën e parë pas kësaj dite»)
  function ditaVecante(ap, date) {
    const d = date.getDate(), m = date.getMonth() + 1, wd = date.getDay();
    const z = (mu, rx) => { const s = muaji(ap, mu), it = s && s.items.find((x) => rx.test(norm(x.title) + " " + norm((x.pre || []).concat(x.v || [])[0]))); return ownPre(it); };
    const in_ = (mu, a, b) => m === mu && d >= a && d <= b;
    if (wd === 0) {
      if (in_(12, 11, 17)) return z(12, /^lajmerim .*paraeterit/);
      if (in_(12, 18, 24)) return z(12, /^te dielen perpara lindjes/);
      if (in_(12, 26, 31)) return z(12, /^te dielen pas lindjes/);
      if (in_(1, 2, 5)) return z(12, /^te dielen perpara epifanise/);
      if (in_(1, 7, 13)) return z(1, /^te dielen pas epifanise/);
      if (in_(9, 7, 13)) return z(9, /^te dielen perpara lartesimit/);
      if (in_(10, 11, 17)) return z(10, /^lajmerim .*eterve/);
      if (in_(7, 13, 19)) return z(7, /^te dielen e eterve/);
    }
    if (wd === 6) {
      if (in_(12, 26, 31)) return z(12, /^te shtunen pas lindjes/);
      if (in_(1, 7, 13)) return z(1, /^te shtunen pas epifanise/);
      if (in_(9, 7, 13)) return z(9, /^te shtunen perpara lartesimit/);
    }
    return null;
  }
  /** Paravargu dhe vargu për datën: [titulli, paravargu, «Varg: …»].
      Leximi që cakton Tipikoja vendos: i shenjtit/i së kremtes → zëri i tij te libri; i ditës → e diela e veçantë,
      Triodi/Pentikostari, paravargu i tingullit (të dielën) ose i ditës së javës. */
  function prokOf(ap, date, o = {}) {
    if (!ap) return null;
    const wd = date.getDay(), d = date.getDate(), m = date.getMonth() + 1, nd = norm(o.desc || ""), hit = o.hit;
    const items = index(ap), off = pashkaOff(date);
    const vec = ditaVecante(ap, date);
    if (wd === 0 && m === 12 && d >= 11 && d <= 17 && vec) return vec;       // e diela e Paraetërve
    const lev = LEVIZ[off] ? zeriLevizshem(ap, LEVIZ[off]) : null;
    const eDites = !nd || weekday(nd) >= 0 || /\bdites\b|parakremtues|paskremtues/.test(nd);
    if (!eDites) {
      const ref = o.ref, tgt = hit && hit.it, same = (it) => {
        const st = startOf(it.ref), x = items.find((y) => y.it === it), f = x && follow(items, x);
        return (ref && st && bookOfData(it.ref) === ref.book && st.c === ref.c && st.v === ref.v) || (f && tgt && f.it === tgt);
      };
      const best = (Z) => { const P = Z.filter(ownPre); return ownPre(P.find(same) || P[0]); };
      const D = zerat(ap, d, m);
      let p = best(D);
      if (!p && NJESOJ[m + "-" + d]) p = best(zerat(ap, ...NJESOJ[m + "-" + d]));
      if (p) return p;
      if (lev) return lev;
      // Tipikoja dërgon te leximi i një date tjetër («21 nëntor – Heb. 9:1-7»)
      const rd = norm((o.desc || "") + " " + (o.par || "")).match(new RegExp("\\b(\\d{1,2}) (" + MONTHS.join("|") + ")"));
      if (rd && (p = best(zerat(ap, +rd[1], MONTHS.indexOf(rd[2]) + 1)))) return p;
      // paravargu i vetë leximit, kur është i një shenjtori (jo i një të diele a dite tjetër të javës)
      if (tgt && (/^muaji/.test(hit.sec) || /gjithe shenjtoreve/.test(hit.t)) && (p = ownPre(tgt))) return p;
      // libri e lidh të njëjtin lexim gjithmonë me të njëjtin paravarg (p.sh. «E Diela e Dhjetë» e apostujve, Psalmi 18)
      const dt = D.map((it) => items.find((y) => y.it === it)).map((x) => x && follow(items, x)).find(Boolean);
      for (const T of [tgt, dt && dt.it]) {
        if (!T) continue;
        const P = items.filter((x) => /^muaji/.test(x.sec) && x.it !== T && (follow(items, x) || {}).it === T).map((x) => ownPre(x.it)).filter((q) => q && q.length === 3);
        if (P.length > 1 && new Set(P.map((q) => (q[0].match(/\(([^)]*)\)/) || [])[1])).size === 1) return P[0];
      }
    } else {
      if (vec) return vec;
      if (lev) return lev;
    }
    if (wd === 0) {
      const t = prokLines(weekProkeimenon(ap, 0, o.tone >= 0 ? o.tone : toneSunday(date))), w = hit && ownPre(hit.it);
      const ps = (q) => q && (q[0].match(/Psalmi\s*(\d+)/) || [])[1];
      return w && ps(w) && ps(w) === ps(t) && w.length === 3 ? w : t;   // i njëjti paravarg: fjalët e vetë leximit
    }
    if (wd === 6) { const s = muaji(ap, 1), it = s && s.items.find((x) => /^te shtunen pas epifanise/.test(norm(x.title))); return ownPre(it); }   // e shtuna: Psalmi 31
    return prokLines(weekProkeimenon(ap, wd, -1));
  }

  function entryOf(tp, date) {
    if (!tp || !tp.sections || (tp.year && +tp.year !== date.getFullYear()) || (!tp.year && date.getFullYear() !== 2026)) return null;
    const sec = tp.sections[date.getMonth()];
    return sec && sec.items.find((x) => parseInt(x.title, 10) === date.getDate()) || null;
  }

  /** Leximet e Liturgjisë për datën, sipas Tipikosë. */
  // Lidhjet e verifikuara për 9–31 dhjetor 2026 në Ungjillorin e përfshirë në app.
  const G26 = [
    ["Llk. 8:16-21",10,2,"e2zmyx"],
    ["Llk. 21:28-33",2,77,"1mmo84j"],
    ["Llk. 21:37-22:8",2,78,"1gowama"],
    ["Jn. 10:9-16",7,0,"ng64zr"],
    ["Llk. 14:16-24, Mt. 22:14",2,73,"17g8fan"],
    ["Mk. 8:11-21",2,81,"1gkf11q"],
    ["Mk. 2:23-3:5",10,6,"oars7t"],
    ["Mk. 8:30-34",2,83,"ou3ee3"],
    ["Mk. 9:10-15",2,84,"qiw4gp"],
    ["Mk. 9:33-41",2,85,"1758e8r"],
    ["Llk. 13:19-29",2,79,"15mswlx"],
    ["Mt. 1:1-25",10,12,"k934k9"],
    ["Mk. 9:42-10:1",2,88,"18m8o3i"],
    ["Mk. 10:2-12",2,89,"s7w8mf"],
    ["Mk. 10:11-16",2,90,"1o8pc9i"],
    ["Lk. 2:1-20",10,14,"1lqgk4c"],
    ["Mt. 2:1-12",10,19,"s4jfof"],
    ["Mt. 12:15-21",10,24,"1kdy2e9"],
    ["Mt. 2:13-23",10,16,"1x8qkvh"],
    ["Mk. 10:46-52",2,95,"1fm6qmb"],
    ["Mt. 2:13-23",10,16,"1x8qkvh"],
    ["Mk. 11:22-26",2,97,"zzh0ym"],
    ["Mk. 11:27-33",2,98,"azmmw2"]
  ];
  function gospelTextKey(v) {
    let h = 2166136261;
    for (const ch of v.join(" ").normalize("NFD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""))
      h = Math.imul(h ^ ch.codePointAt(0), 16777619);
    return (h >>> 0).toString(36);
  }
  function verifiedG26(d, ref, ug) {
    const [raw, si, ii, key] = G26[d.getDate() - 9];
    if (!ref || ref.raw !== raw) return null;
    const section = ug?.sections?.[si], it = section?.items?.[ii];
    if (!it?.v?.length || gospelTextKey(it.v) !== key) return null;
    let v = it.v;
    // Fundi Mt. 1:24–25 ruhet te Mëngjesorja e Lindjes në po këtë Ungjillor.
    if (d.getDate() === 20) {
      const all = ug?.sections?.[10]?.items?.[18]?.v?.join(" ") || "", at = all.lastIndexOf("Edhe Josifi, si u zgjua"), end = at < 0 ? [] : [all.slice(at)];
      if (!end.length || gospelTextKey(end) !== "1060lpa") return null;
      v = v.concat(end);
    }
    const src = {LUK:"Sipas Llukait",MRK:"Sipas Markut",MAT:"Sipas Mattheut",JHN:"Sipas Joanit"};
    return {item:{...it,ref:src[ref.book]+(d.getDate()===13?" dhe Mattheut":""),v},section:section.title};
  }

  // Referenca e Tipikosë dhe gjurma e çiftit të verifikuar në Apostull.
  const AP26_PRE = {
    9:["Gal. 4:22-27",7,19,"1df0753"], 12:["Efes. 5:8-19",10,11,"1d7c2wx"],
    15:["2 Tim. 1:8-18",10,15,"19ep56u"], 17:["Heb. 11:33-12:2",2,6,"1f2upcn"],
    24:["Heb. 1:1-12",10,25,"1abagkl"], 25:["Gal. 4:4-7",10,26,"qyz5u1"],
    26:["1 Tim. 6:11-16",10,30,"1iijkho"],
  };
  function pairedPre26(ap, date, raw) {
    const dd=date.getDate(), wd=date.getDay(), spec=AP26_PRE[dd];
    // 28–31 dhjetor 2026: përzgjedhja e GOARCH-it dhe formulimet e Apostullit/Psaltirit vendor; leximet e Tipikosë nuk ndryshohen.
    if (dd===29 && raw==="Heb. 12:25-27, 13:22-25") return ["Paravargu Tingulli Rëndë (Psalmi 63)","I drejti do të gëzohet në Zotin dhe do të shpresojë tek ai.","Vargu: Dëgjoje, o Perëndi, zërin tim kur lutem te ti."];
    if (dd===30 && raw==="Jak. 1:1-18") return ["Paravargu Tingulli III Oda e Perëndilindëses (Lukai 1)","Shpirti im madhëron Zotin dhe fryma ime u ngazëllua për Perëndinë shpëtimtarin tim.","Vargu: Se hodhi sytë mbi përulësinë e shërbëtores së tij. Se ja që tani e tutje gjithë brezat do të më lumërojnë."];
    if (dd===31 && raw==="Jak. 1:19-27") return ["Paravargu Ting. Tërth. IV (Psalmi 65)","Gjithë dheu le të falet e të të psalë ty; le t’i psalin, pra, emrit tënd.","Vargu: Brohorisni për Zotin, gjithë dheu."];
    if (spec && raw===spec[0]) {
      const lines=goodPre(ap?.sections?.[spec[1]]?.items?.[spec[2]]?.pre);
      if (lines && gospelTextKey(lines)===spec[3]) {
        const [heading,...body]=lines;
        const parts = dd===15 ? body[0]?.split(/(?<=\.)\s+(?=Ç'shpagim\b)/)
          : dd===24 ? body[0]?.split(/(?<=\.)\s+(?=Kërko\b)/) : body;
        if (parts?.length===2 && parts.every(Boolean)) {
          // «Psalmi 12» në Mbrëmësoren e Lindjes është gabim shtypi: të dy rreshtat janë nga Psalmi 2.
          return [dd===24 ? heading.replace("Psalmi 12","Psalmi 2") : heading,
            parts[0], "Varg: "+parts[1].replace(/^Varg(?:u)?\s*:\s*/i, "")];
        }
      }
    }
    // Çifti i zakonshëm i së shtunës, jo rubrika e një kremteje tjetër.
    if (wd===6) return ["Paravargu (Psalmi 31)","Gëzohuni më Zotin dhe ngazëllohuni o të drejtë.","Varg: Lum kujt iu falën paudhësitë."];
    return ap ? weekProkeimenon(ap,wd,-1) : null;
  }
  // Tipikoja 2027 ka edhe rreshta të pavarur «APOSTULLI ... – Rom. 1:1-7.»
  // (pa kllapa; ndonjëherë me vetëm kllapën mbyllëse). Normalizo vetëm etiketën
  // e leximit në fillim të bllokut, me një referencë biblike të qartë e të parsuar.
  // Mbaj përshkrimin e ditës/shenjtorit veç nga data ose cikli i referimit.
  function bracketBareReading(line) {
    const t = String(line || "");
    const label = /^(APOSTULL\w*|UNGJILL\w*)\s+/.exec(t);
    if (!label || /m[eë]ngjesor/i.test(t.slice(0,100))) return t;
    // Vetëm një kllapë hapëse e pambyllur, me referencë të plotë në fund të bllokut.
    // P.sh. «UNGJILLI paskremtues (... - Llk. 20:1-8.».
    if ((t.match(/\(/g)||[]).length===1 && !t.includes(")")) {
      const at=t.indexOf("("), tail=t.slice(at+1).trim().replace(/\.$/,"");
      const ref=parseRef(tail,/^UNGJ/.test(label[1]));
      if (ref && ref.v!=null && /\d$/.test(tail) &&
          /^UNGJ/.test(label[1])===["MAT","MRK","LUK","JHN"].includes(ref.book))
        return t.slice(0,at+1)+tail+")"+(t.trimEnd().endsWith(".")?".":"");
      return t;
    }
    const sep = /\s[–—-]\s*/g;
    const first = sep.exec(t);
    if (!first || t.slice(0, first.index).includes("(")) return t;
    // Referencat në kllapa ekzistojnë tashmë; ndrysho vetëm formën e zhveshur.
    if (t.slice(0, first.index + first[0].length).includes("(")) return t;
    const tail = t.slice(first.index + first[0].length);
    const refRx = /(?:^|[–—-]\s*)((?:[1-3]\s*)?[A-ZÇË][a-zçë]{0,6}\.?\s*:?\s*\d+(?:\s*[:.]\s*\d+)?(?:\s*[-–]\s*\d+(?:\s*:\s*\d+)?)?(?:\s*[,;]\s*\d+(?:\s*:\s*\d+)?(?:\s*[-–]\s*\d+(?:\s*:\s*\d+)?)?)*)(?=\s*(?:[.)]|$))/gu;
    let hit;
    while ((hit = refRx.exec(tail))) {
      const raw = hit[1].trim(), gospel = /^UNGJ/.test(label[1]), ref = parseRef(raw, gospel);
      if (!ref || ref.v == null || gospel !== ["MAT","MRK","LUK","JHN"].includes(ref.book)) continue;
      const before = tail.slice(0, hit.index), end = hit.index + hit[0].length;
      // Një kllapë e hapur përpara referencës i takon formatit ekzistues, jo këtij normalizimi.
      if (before.includes("(")) return t;
      return t.slice(0, first.index).trimEnd() + " (" + tail.slice(0,end).trim() + ")" + tail.slice(end).replace(/^\s*\)/,"");
    }
    return t;
  }
  function forDate(date, tp, ap, ug) {
    const e = entryOf(tp, date);
    if (!e) return null;
    const blocks = e.blocks || [];
    const lit = blocks.findIndex((b) => b.t === "h" && /Liturgji/i.test(b.x));
    const verifiedWindow = date.getFullYear() === 2026 && date.getMonth() === 11 && date.getDate() >= 9 && date.getDate() <= 31;
    // Dy krerë radhazi të të njëjtës Liturgji nuk janë dy shërbesa
    // (p.sh. «Liturgjia Hyjnore.» / «Në Liturgji», 14 shtator 2027).
    let litHead = lit;
    while (litHead >= 0 && blocks[litHead+1]?.t === "h" &&
      (/Liturgji/i.test(blocks[litHead+1].x) || /^E SHËN VASILIT TË MADH$/i.test(blocks[litHead+1].x.trim()))) litHead++;
    const end = litHead >= 0 ? blocks.findIndex((b,i)=>i>litHead&&b.t==="h") : -1;
    const part = litHead >= 0 ? blocks.slice(litHead+1, end>0?end:undefined) : blocks;
    // fjalët e ndara në fund të rreshtit («PËRLËSHO- RET») bashkohen; vargjet «12:1- 10» mbeten 12:1-10 (jo «12:110»)
    const text = part.filter((b) => b.t !== "h").map((b) => bracketBareReading(b.x)).join(" ").replace(/(\p{L})- (\p{L})/gu, "$1$2").replace(/(\d)- (\d)/g, "$1-$2")
      .replace(/((?:APOSTULL|UNGJILL)\p{Lu}*\s[^().]{3,90}?)\s[–-]\s((?:[1-3]\s)?\p{Lu}\p{Ll}+\.?\s*\d[^()]{0,40})\)/gu, "$1 ($2)");
    const head = blocks.filter((b) => b.t === "fast").map((b) => b.x).join(" ");
    const tone = toneOf(head);
    const day = { d: date.getDate(), m: date.getMonth() + 1 };
    const out = { apostle: [], gospel: [], tone, title: e.title };
    const re = /(APOSTULL\w*|UNGJILL\w*)\s*:?\s*([^()]{0,170}?)\s*\(((?:[^()]|\([^()]*\))*)\)/g;
    let m;
    while ((m = re.exec(text))) {
      const isG = /^UNGJ/.test(m[1]);
      const desc = m[2].trim();
      if (/m[eë]ngjesor/i.test(desc)) continue;
      const ref = parseRef(m[3], isG);
      let hit = find(index(isG ? ug : ap), ref, desc + " " + m[3], day, isG);
      if (!hit && !isG) { const nd = norm(desc), sp = SPEC_TEXT.find(([dr]) => dr.test(nd)); if (sp) hit = index(ap).find((x) => sp[1].test(x.t) && !/^shih/i.test(x.it.ref || "")) || null; }
      const r = { desc, ref: ref ? ref.raw : m[3].trim(), book: (ref && ref.book) || (hit && hit.book) || "", item: hit ? hit.it : null, section: hit ? hit.s : "" };
      if (isG && verifiedWindow) {
        const exact = verifiedG26(date, ref, ug);
        r.item = exact?.item || null;
        r.section = exact?.section || "";
        r.verifiedTipikon = Boolean(exact);
      }
      if (!isG && verifiedWindow && date.getDay() !== 0) {
        r.pairedPre = true;
        r.pre = pairedPre26(ap, date, r.ref);
      } else if (!isG) {
        // paravargu dhe vargu: sipas leximit që cakton Tipikoja dhe librit të Apostullit (shih prokOf)
        r.pre = prokOf(ap, date, { desc, par: m[3], ref, hit, tone });
      }
      (isG ? out.gospel : out.apostle).push(r);
    }
    // Pashka dhe Java e Madhe: Tipikoja dërgon te «Libri i Javës së Madhe», leximet merren nga Apostulli dhe Ungjilli
    const off = Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12) - pascha(date.getFullYear())) / 864e5);
    if (off === 0 || ((off === -3 || off === -1) && !out.apostle.length && !out.gospel.length)) {
      const take = (bk, test, ref, isG) => { const x = index(bk).find((y) => test(y.t) && !/^shih/i.test(y.it.ref || "")); return x ? { desc: "", ref, book: x.book, item: x.it, section: x.s, pre: isG ? undefined : prokLines(goodPre(x.it.pre)) } : null; };
      const pa = off === 0 ? take(ap, (t) => /pashk/.test(t) && /diel/.test(t), "Vep. 1:1-8") : null;
      const pg = off === 0 ? take(ug, (t) => /pashk/.test(t) && /liturgji/.test(t), "Jn. 1:1-17", true)
        : off === -3 ? take(ug, (t) => /enjten e madhe/.test(t) && /liturgji/.test(t), "Mt. 26:2-20; Jn. 13:3-17; Mt. 26:21-39; Llk. 22:43-45; Mt. 26:40-27:2", true)
        : take(ug, (t) => /shtunen e madhe/.test(t) && /liturgji/.test(t), "Mt. 28:1-20", true);
      if (pa) out.apostle = [pa];
      if (pg) out.gospel = [pg];
    }
    // Triodi dhe Pentikostari: kur s'u gjet asnjë tekst, merret ungjilli i ditës sipas largësisë nga Pashka
    const TRI = { "-56": /mishndalimit/, "-43": /shtunen e javes se pare te kreshmes/, "-42": /dielen e pare te kreshmes/, "24": /mespentikost/, "35": /te verbrit.*liturgji/, "49": /pentikostise.*liturgji/, "55": /shtunen pas pentikost/ };
    if (TRI[off]) for (const g of out.gospel) {
      if (g.item) continue;
      const x = index(ug).find((y) => TRI[off].test(y.t) && !/^shih/i.test(y.it.ref || "") && (!g.book || y.book === g.book));
      if (x) { g.item = x.it; g.section = x.s; }
    }
    return out.apostle.length || out.gospel.length ? out : null;
  }
  // Pashka orthodhokse (kalendari julian → gregorian), si Fast.pascha te app.js
  function pascha(y) {
    const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
    const m = Math.floor((d + e + 114) / 31), day = ((d + e + 114) % 31) + 1;
    return new Date(y, m - 1, day + 13, 12);
  }

  // Mbrëmësorja e së kremtes ka «LEXIMET biblike» (Profecitë)
  function hasVespersReadings(e) {
    if (!e) return false;
    const b = e.blocks || [];
    const i = b.findIndex((x) => x.t === "h" && /Mbrëmësore/i.test(x.x));
    const j = i >= 0 ? b.findIndex((x, k) => k > i && x.t === "h") : -1;
    const t = (i >= 0 ? b.slice(i + 1, j > 0 ? j : undefined) : b).map((x) => x.x).join(" ");
    return (/LEXIMET biblike/i.test(t) || /Leximi I:/.test(t)) &&!/Leximet biblike[^.]{0,30}nuk thuhen/i.test(t);
  }

  root.Lexime = { forDate, entryOf, hasVespersReadings, parseRef, weekNum, weekday, toneOf, weekProkeimenon, prokOf, norm, bookOfData };
})(typeof window !== "undefined" ? window : globalThis);
