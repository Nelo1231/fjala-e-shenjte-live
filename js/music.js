/* Muzikë bizantine 24/7 — vetëm himne (pa biseda), sipas kohës liturgjike:
   - Krishtlindje, Theofani, Triod, Java e Madhe, Pashkë → himnet e periudhës;
   - të dielave → vetëm himnet e tingullit të javës (Tetëtingullshi);
   - Mix (shqip, greqisht, anglisht) ose një gjuhë e vetme — ndërrohet me një prekje.
   Kur luan Radio Ngjallja, muzika ndalet; kur mbyllet radioja, rinis vetë. */
(function () {
  "use strict";

  const STATIONS = {
    sq: { label: "Shqip", name: "Kori bizantin “Shën Joan Kukuzeli”", channel: "UC57U8o2eBLgiDdWq40vKcsQ" },
    el: { label: "Ελληνικά", name: "Ελληνική Βυζαντινή Χορωδία · Cappella Romana", channel: "UCfx05UlsQinI-5ht45eaCZQ" },
    en: { label: "English", name: "Boston Byzantine Choir", channel: "UCpm-QdjTFA455sPHHIwEidg" },
    athos: { label: "Athos", name: "Etërit e Malit Athos · Simonopetra · Vatopedi" },
    ro: { label: "Română", name: "Kore bizantine rumune · Tronos" },
    ru: { label: "Русский", name: "Kore ortodokse ruse · Valaam · Sretenski" },
    ka: { label: "ქართული", name: "Kore ortodokse gjeorgjiane · Sameba · Svetitskhoveli" },
    gr: { label: "Gregoriane", name: "Këngë gregoriane" },
    ar: { label: "العربية", name: "Kore bizantine arabe · Patriarkana e Antiokisë" },
    sr: { label: "Српски", name: "Kore ortodokse serbe · Melodi · Kovilj · Dečani" },
    mk: { label: "Македонски", name: "Kore ortodokse maqedonase · Jovan Kukuzel" },
    bg: { label: "Български", name: "Kore bizantine bullgare" },
  };
  // Mix: kryesisht kori shqip dhe greqisht, me arabisht, gjeorgjisht e gjuhët e tjera
  const MIX_WEIGHTS = { gr: 0.075, el: 0.19, sq: 0.15, ka: 0.13, ar: 0.11, athos: 0.09, ro: 0.08, ru: 0.06, sr: 0.06, en: 0.05, mk: 0.04, bg: 0.04 };   // larmi: greqisht (me Kabarnos), shqip, gjeorgjisht, arabisht dhe gjuhët e tjera (peshat normalizohen)
  const TONE_NAME = { 1: "Tingulli i Parë", 2: "Tingulli i Dytë", 3: "Tingulli i Tretë", 4: "Tingulli i Katërt", 5: "Tingulli Tërthor i të Parit", 6: "Tingulli Tërthor i të Dytit", 7: "Tingulli i Rëndë", 8: "Tingulli Tërthor i të Katërtit" };
  const PERIOD_NAME = { krishtlindje: "Krishtlindja", theofania: "Theofania", triodi: "Triodi", javaemadhe: "Java e Madhe", pashka: "Pesëdhjetorja · Pashka" };

  // Christmas Day 2026, 00:00–24:00 Europe/Tirane. Existing catalogue metadata only.
  const XMAS_FROM = Date.UTC(2026, 11, 24, 23), XMAS_UNTIL = Date.UTC(2026, 11, 25, 23);
  const XMAS_IDS = new Set(["vKb3zf181cY","WnCXJgzOM6s","UzS_kVNWLeM","WWUwQKUKtso","DyuG7s84QDE","eTfbnNUZE48","vfjA8z-PboQ","JUy5mpRSUDM","Z1LLXmI8Juo","MqGlMSAtVPs","vrZLgRPi4Zs","P08B8IjcCJA","iJafAaM-vAU","ki5NKRcAHqM","ZUNs4CgKiTw","tK3Yt5muBm8","r5kUVX3XSB8","1Pe4RGdsPHs","YkkrK1G6myA","UzMK8JAutnw","Vlt6zPryLhY","iNmoal1lZLY","deFv0dO7tuA","4eVeI4Tx62M","yBYFoaS127g","08mkvS0LB7Y","zty7RV8Cv70","mpRqvRiJMzI","O5hQSfNCV6U","74AIwtPnL5k","AulFpgRwKPE","Pyh9ShHIfaI","Y1_CGJ7d9hc","7sdjWCf-uzI","wHE9KeMsckA","FFQTaKgCups","AjVlK1qs5ug","IX122iwRzRM","nfWn5lY4GKg","HiIqnkjmO98","Sg8zRm623FE","0GP1zD8HjMY","FccGM57_tfE","gnEqoMYjXSo","x3HMHyistHM","GYmhsKUGWGI","78Daq6EWIYU","m3bEcEnp5j0","jy6xNSNFaxU","WVyqnM0DViE","-rvoO3AfNg8","Ikz3YudCjB0","Dd52IwJlPVo","3N_uLuqGAFc","B1mfPlnPqfs","R3nIPAw8mLY","q5gz0wtiYEM","Oqi5zcb_jWQ","7BGFnV1vueY","zO56g2AQEhU","KQN6JC8pPrg","I3jETkY_w68","Erv_Ejp9dek","3DQ1bZvK3u8","lvlygZsnQ0M","mmUYd_GpsA0","goqBLQDi5tQ","dbze0w9irjc","kKw1wRyVKY8","TFpEEhVJh7g","WvTaQrNqKq4","ZLa9oGxcxWk","ReBRyFCTVJ0","iMMy10wR5tk","iSdt6uprwTg","YB7cOt9X5Ac","B1nn9nscUro","99ZL8fOJaR4","mpiZNGq-ycw","Qpfa-7qiqSg","lky5ZjDF98k","yiWmR_VBFwM","3GyRu9es5Ts","m0L2C6x5j2Q","cJGrAG-jgjU","wD-IKu3B0xk","aD30jkmLevk","XNUocXPaKrA","H7dE5UJqMTE","Xmep6lS21HM","2blHGmGEXaE","Xlf2zS1HNCI","WzQwLyavXZQ","ruMpPoP769A","gKH3IIGCk_8","NF8bThgiACo","hc7w1rJgoCk","GuA6PJBJHWw","LKwcs_rS61o","c6AC_fMWlcQ","g9lVP_1gnKE","hI0ZNx1eQsE","ByXfJldNaA4","GIR5SAFQj-o","praI3628LG8","yBIX-k73c98","VPJFC7rDueM","-1G28o32Wn0","MU3rAos9OPY","6RwII1sAO54","6AvCJFeCYzo","YJm1U4wyhNM","LgiwuVRHfTo","OiM3Tl3LDqs","3kfXGGnsVYU","gcAPwPVdX0s","he-mwKIE8oA","P9-E2w9elyU","dWxnO37tAlM","32Ne3gempCk","BrBjxVddt2k","tvzKywjJF_Y","Uez-JIB4Xdo","jti5JmPPdok","VvccUbtZfWg","DZmBy-1jlgk","ThtTyoyz8fo","5shi2NJuuDg","oqPIf7uKK5M","2ZRsxHQ5SjY","N4-uHzzNlC4","6DuBTo9n2jM","3zyLlH4RZc8","18zzZPO1FrA","_4eHqh5_ciw","5do9x4HuQRU","8nmCHRq2I9g","z_K3tc5nSCY","o1eSoKn2Tho","l_JNz4ic584","aTQCtVPYrm8","52G9ZSMRkXk","-Fdyd59bdYk","UPw9cF4IG7Q","DaYxINcVerY","q4TaNSH9mx4","jqPMByYQ_wM","hjL3eUvEris","dNfbifY7cQs","93T8lZWnE_4","_T7fQyQ-Dck","YHC5RAT317o","cXUB8BTXdUY","Dx2hV7FyXm8","PCLfbzpZy1k","rc8XpMNWjCQ","BCqnV7DpAH0","hgDfXLyPcWc","KwV3zvbgXSU","g_VwfKKHCZk","F5orFpix-SI","VUVGGWnthoQ","3kqHTcc0lQk","gsr4uant4BE","O2UHtARxGBI","in4qfoGcleE","uAOs2VoganI","vDrNtPws7oQ","wSyC33rj0Xo","eVhuJTzwd0w","0s9m5oMnZms","eSipEiA2SPw","KREmSW-_Xqs","fJN34VM5mQM","INZCGIzaczg","xlv7FYFwv6c","zkFe-WQ3sVY","dGn6F0xiIxQ","MvjiVam2HO4","SGSHpWLGwdg","BF2T11bb-V4","ps1y-fqyo74","xVa5PMkDUZ4","pE2hOPyfP4M","fygbfk8sjTA","tjGvyuYzZeE","13bxOCM1oCY","PthYtgU4fQA","yz136W5INt4","TpE7al9VdEU","Hahjc24jdaQ","x23KJSFVsFQ","0zkgLW6jg3E","5TL4mp9gicA","UOWL8ZmtHF8","0aJe2tIS9vA","Kle4q5mWlUE","MnxPyDgMncA","itoyHNbHSPE","fMfSM6Q0cwk","oizN0IR60Uo","rsPjHzbA9r4","52lEethhS-0","8F4tnHy_s0Q","6VJcKKx7o9Y","_ReTPxGdMTI","aKO4pDDyYCA","kJnElyILn1U","KTPF3YCl5YI","Pe8cQEN88Fk","1fCm6ljlFRc","HAlv3DsWSz4","q1t_be0sWfQ","AxITVsb13wU","JdGNtQ4SCQ4","dU7PmcUPdRk","4X4WRw3sW-c","0HI5IYHk8_o","86nnOZJ7EM4","xW2zwv6BNS0","MOqbciffpYI","FeAIoYMgipw","rIX2CJgpxPk","cl-jdB_1uoQ","ASpva3d1VEw","KIV_tELs8uc","mn9sbcJoJAk","x0zWMNPMmfM","p1aHSBEOTy0","eaX1PXQp-aI","Apf0lGHSqFw"]);
  const christmasOnly = (now = Date.now()) => now >= XMAS_FROM && now < XMAS_UNTIL;
  const festiveAllowed = (v) => !!v && XMAS_IDS.has(v.id);
  const allowedToday = (v) => !christmasOnly() || festiveAllowed(v);
  const LS = "fs.music", OTA_MUSIC = "fs.music.ota";
  // Vetëm për një rifreskim të kontrolluar: mos e rikthe një gjendje të vjetër pas nisjes normale.
  let otaRestore = null;
  try { const o = JSON.parse(localStorage.getItem(OTA_MUSIC) || "null"); localStorage.removeItem(OTA_MUSIC); if (o && Date.now() - o.at >= 0 && Date.now() - o.at < 5 * 60e3) otaRestore = o; } catch (_) {}
  const saved = read();
  const state = { mode: (saved.mode === "mix" || STATIONS[saved.mode]) ? saved.mode : "mix", cur: "sq", video: null };
  let player = null, ready = false, playing = false, wantPlay = false, errors = 0, ytState = -1, userPaused = false, suspended = false;
  if (otaRestore && otaRestore.mode === state.mode) {
    if (otaRestore.video && allowedToday(otaRestore.video) && /^[A-Za-z0-9_-]{11}$/.test(otaRestore.video.id)) { state.video = otaRestore.video; state.cur = STATIONS[state.video.l] ? state.video.l : state.cur; }
    wantPlay = otaRestore.wanted !== false; userPaused = !wantPlay;
  } else otaRestore = null;
  const listeners = [];
  const HIST = "fs.music.hist";
  const history = (() => { try { const h = JSON.parse(localStorage.getItem(HIST)); return Array.isArray(h) ? h.slice(-400) : []; } catch (e) { return []; } })();
  const saveHist = () => { try { localStorage.setItem(HIST, JSON.stringify(history.slice(-400))); } catch (e) { /* */ } };

  function read() { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem(LS, JSON.stringify({ mode: state.mode })); } catch (e) { /* */ } }
  const $ = (id) => document.getElementById(id);
  const rand = (n) => Math.floor(Math.random() * n);

  /* ---------- Koha liturgjike ---------- */
  function pascha(y) {                       // Pashka Ortodokse (llogaritja julianе → kalendari gregorian)
    const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
    const m = Math.floor((d + e + 114) / 31), day = ((d + e + 114) % 31) + 1;
    return new Date(y, m - 1, day + 13);
  }
  const DAY = 86400000;
  const atNoon = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
  function liturgy(date) {
    const real = date || new Date();
    if (!date && real.getDay() === 6 && real.getHours() >= 18) date = new Date(real.getTime() + DAY);   // e shtunë mbrëma
    const d = atNoon(date || real);
    const y = d.getFullYear();
    const P = atNoon(pascha(y));
    const diff = Math.round((d - P) / DAY);
    const md = (d.getMonth() + 1) * 100 + d.getDate();
    let period = null;
    if (md >= 1220 || md <= 104) period = "krishtlindje";
    else if (md >= 105 && md <= 114) period = "theofania";
    if (diff >= -70 && diff <= -8) period = "triodi";
    else if (diff >= -7 && diff <= -1) period = "javaemadhe";
    else if (diff >= 0 && diff <= 56) period = "pashka";
    // tingulli i javës: nis me Tingullin I të dielën e Thomait (Pashka + 7)
    const sunday = new Date(d.getTime() - d.getDay() * DAY);
    let thomas = new Date(atNoon(pascha(sunday.getFullYear())).getTime() + 7 * DAY);
    if (sunday < thomas) thomas = new Date(atNoon(pascha(sunday.getFullYear() - 1)).getTime() + 7 * DAY);
    const weeks = Math.round((sunday - thomas) / (7 * DAY));
    const tone = (((weeks % 8) + 8) % 8) + 1;
    // Zbritësoret «Ja Krishti lind» nisin nga Hyrja në Tempull (21 nëntor, mbrëmë): 10% e himneve; nga 26 nëntori 50%; nga 20 dhjetori periudha e plotë
    const t = date || real;
    // Parakrishtlindja (nga mbrëmja e Hyrjes në Tempull, kur nis «Krishti lind»): shumica e himneve janë të periudhës, në të gjitha gjuhët
    const pre = !period && t >= new Date(y, 10, 21, 17) && t < new Date(y, 11, 20) ? 0.85 : 0;
    const para = !period && md >= 801 && md <= 813 && d.getDay() !== 0;   // Kreshma e Fjetjes: Paraklisi (jo të dielën)
    return { period, tone, pre, para, sunday: d.getDay() === 0 };
  }

  /* ---------- Stacione e himne të shtuara nga GitHub: data/kategorite.json → music.stations / music.videos ----------
     stations: [{id, label, name, channel?, weight?}]  (id i ri; weight 0..1 = pjesa në Mix)   videos: [{id, t, l, p?}]  (l = id e stacionit)
     Vlerat e gabuara anashkalohen; stacionet ekzistuese nuk ndryshohen. */
  function katMusic(K) {
    const out = [];
    try {
      const M = K && K.music; if (!M || typeof M !== "object") return out;
      (Array.isArray(M.stations) ? M.stations : []).forEach((x) => {
        if (!x || typeof x.id !== "string" || !/^[a-z0-9_]{2,12}$/.test(x.id) || STATIONS[x.id] || typeof x.label !== "string" || !x.label.trim()) return;
        STATIONS[x.id] = { label: x.label.trim().slice(0, 20), name: String(x.name || x.label).slice(0, 120) };
        if (typeof x.channel === "string" && /^UC[\w-]{22}$/.test(x.channel)) STATIONS[x.id].channel = x.channel;
        const w = +x.weight; if (w > 0 && w <= 0.5) MIX_WEIGHTS[x.id] = w;
        const seg = document.querySelector("#musicSheet .music-more");
        if (seg && !seg.querySelector('[data-lang="' + x.id + '"]')) {
          const b = document.createElement("button");
          b.setAttribute("role", "radio"); b.dataset.lang = x.id; b.textContent = STATIONS[x.id].label; b.setAttribute("aria-checked", String(state.mode === x.id));
          seg.appendChild(b);
        }
      });
      (Array.isArray(M.videos) ? M.videos : []).forEach((v) => { if (v && typeof v.id === "string" && /^[\w-]{11}$/.test(v.id) && typeof v.t === "string" && v.t.trim() && typeof v.l === "string" && STATIONS[v.l]) out.push({ id: v.id, t: v.t.trim(), l: v.l, p: typeof v.p === "string" ? v.p : "" }); });
    } catch (e) { /* */ }
    return out;
  }

  /* ---------- Katalogu i himneve ---------- */
  let catalog = null, catalogLoad = null, gregLoad = null, gregRetryAfter = 0;
  const GREG_DATA = "himnet_gregoriane";
  const GREG_URL = "https://nelo1231.github.io/fjala-e-shenjte-live/data/himnet_gregoriane.json";
  const gregorians = (g) => (Array.isArray(g?.videos) ? g.videos : []).filter((v) => v && v.l === "gr" && /^[\w-]{11}$/.test(v.id || "") && typeof v.t === "string" && v.t.trim());
  const readHost = (name) => Promise.resolve().then(() => window.FSAdminHost?.load?.(name)).catch(() => null);

  // APK-të e vjetra nuk e kanë këtë skedar në paketë; OTA mund ta sjellë pas nisjes së luajtësit.
  async function loadGregorian(force) {
    const current = gregorians(window.FS_DATA?.[GREG_DATA]);
    if (current.length) return current;
    if (gregLoad) return gregLoad;
    if (!force && Date.now() < gregRetryAfter) return [];
    gregLoad = (async () => {
      const local = gregorians(await readHost(GREG_DATA));
      if (local.length) return local;
      if (navigator.onLine === false) return [];
      const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 7000);
      try {
        const r = await fetch(GREG_URL, { signal: ctl.signal, credentials: "omit" });
        return r.ok ? gregorians(await r.json()) : [];
      } catch (_) {
        return [];
      } finally { clearTimeout(timer); }
    })().then((tracks) => {
      if (tracks.length) (window.FS_DATA ||= {})[GREG_DATA] = { videos: tracks };
      else gregRetryAfter = Date.now() + 30000;
      return tracks;
    }).finally(() => { gregLoad = null; });
    return gregLoad;
  }

  function loadCatalog() {
    if (catalog) return Promise.resolve(christmasOnly() ? catalog.filter(festiveAllowed) : catalog);
    if (catalogLoad) return catalogLoad;
    window.FS_DATA ||= {};
    const bundled = () => window.FS_DATA.himnet;
    const base = window.FSAdminHost?.load
      ? Promise.all([readHost("himnet"), readHost("kategorite"), readHost("himnet_autori")])
      : new Promise((resolve) => {
        const done = () => resolve([bundled(), null, null]);
        if (bundled()) return done();
        const s = document.createElement("script");
        s.src = "data/himnet.js";
        s.onload = done; s.onerror = done;
        document.head.appendChild(s);
      });
    catalogLoad = Promise.all([base, loadGregorian(false)]).then(([[h, k, a], gr]) => {
      const mine = ((a && a.videos) || []).filter((v) => v && /^[\w-]{11}$/.test(v.id || "") && v.t && STATIONS[v.l] && shqipOK(v));
      const off = new Set(((a && a.hiq) || []).concat(mine.map((v) => v.id)));
      catalog = enrich(mine.concat(((h || bundled())?.videos || []).concat(katMusic(k), gr).filter((v) => !off.has(v.id))));
      return christmasOnly() ? catalog.filter(festiveAllowed) : catalog;
    }).finally(() => { catalogLoad = null; });
    return catalogLoad;
  }

  // vetëm himne: këngë popullore, kolona filmash e montazhe «epike» nuk luhen
  const NOT_HYMN = /Конь\b|Не для меня|Putin|Cossack|Расторгуев|Пробуждение|\bOST\b|«Православие»|"Orthodoxy"|Trio Mandili|Military|Intro Theme/i;
  const ROM = { i: 1, ii: 2, iii: 3, iv: 4, v: 5, vi: 6, vii: 7, viii: 8 };
  const GRK = { "α": 1, "β": 2, "γ": 3, "δ": 4, "a": 1, "b": 2 };
  // tingulli nga titulli, në çdo gjuhë: «ήχος πλ. α΄», «Mode 3», «Tone 8», «glasul 5», «ehul I», «глас 6»
  function toneOf(t) {
    let m = t.match(/(?:[ἠἦἡήηΗΉἨἬ]|['’]Η)χο[ςυ]\s*(πλ\.?\s*(?:τοῦ\s*)?)?([αβγδΑΒΓΔAB])\s*['ʹ΄’!]?/);
    if (m) { const k = GRK[m[2].toLowerCase()]; if (k) return m[1] ? k + 4 : k; }
    if (/(?:ἦ|ή|η)χο[ςυ]\s*βαρ[ύυ]/i.test(t) || /Βαρύς/.test(t)) return 7;
    if ((m = t.match(/\b(?:Tone|Mode|Echos)\s*([1-8])\b/i)) || (m = t.match(/\b([1-8])(?:st|nd|rd|th)\s+(?:tone|mode)\b/i))) return +m[1];
    if ((m = t.match(/\b(?:glas(?:ul)?|ehul)\s*([1-8]|viii|vii|vi|iv|v|iii|ii|i)\b/i))) return /\d/.test(m[1]) ? +m[1] : ROM[m[1].toLowerCase()];
    if ((m = t.match(/глас\s*([1-8])/i))) return +m[1];
    if ((m = t.match(/اللحن\s*(الأول|الثاني|الثالث|الرابع|الخامس|السادس|السابع|الثامن)/))) return ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن"].indexOf(m[1]) + 1;
    if ((m = t.match(/ხმა\s*(VIII|VII|VI|IV|V|III|II|I|[1-8]|[ა-ჰ])(?![\p{L}\d])/iu))) {   // gjeorgjisht: «ხმა ა» / «ხმა VIII»
      const g = m[1].toUpperCase(); return /\d/.test(g) ? +g : (ROM[g.toLowerCase()] || "აბგდევზთ".indexOf(g) + 1 || 0);
    }
    return 0;
  }
  // periudha nga titulli (që himnet e Pashkës, Krishtlindjes etj. të mos dalin jashtë kohës së tyre)
  const PER_RE = [
    ["pashka", /Christ is risen|Χριστ[οό]ς\s+[Αα]ν[εέ]στη|Hristos a înviat|Христос воскресе|\bPascha\b|\bEaster\b|Πάσχα|Krishti u ngjall|აღდგომ|ქრისტე აღს?დგა|المسيح قام|القيامة/i],
    ["javaemadhe", /Bridegroom|Νυμφίος|Holy Week|Great Week|Săptămâna Mare|Страстн|Epitaph|Επιτάφι|Ai zoi en tafo|Αι γενεαί|ვნების კვირ|დიდი პარასკევ|ხორცითა მიიძინე|შვენიერმან იოსებ|الجمعة العظيمة|الأسبوع العظيم|الآلام/i],
    ["theofania", /Theophany|Θεοφάνει|\bΦώτα|Botezul Domnului|Богоявлени|Ujit e Bekuar|Pagëzimi i Krishtit|ნათლისღებ|იორდანეს|الظهور الإلهي|الغطاس/i],
    ["krishtlindje", /Christmas|Nativity of (?:Christ|our Lord|the Lord)|Augustus Reigned|Circumcision|Χριστούγεννα|Χριστουγ|Nașterea Domnului|Рождество Христово|Krishtlindj|ქრისტეშობ|საშობაო|შობის|შობამან|ალილო|ميلاد/i],
    ["triodi", /Let My Prayer Arise|Κατευθυνθήτω|Mary of Egypt|\bLent\b|Postul Mare|Великого поста|Τριώδιο|დიდმარხვ|მონანიების|Penitential|الصوم الكبير/i],
  ];
  // Shqip: pranohen vetëm regjistrimet bizantine të Korit Shën Joan Kukuzeli.
  const shqipOK = (v) => v.l !== "sq" || (v.c === "Kori Bizantin Shën Joan Kukuzeli" && v.b === 1);
  function enrich(list) {
    return list.filter((v) => v && shqipOK(v) && !NOT_HYMN.test(v.t || "")).map((v) => {
      if (v.tone && v.p) return v;
      const o = Object.assign({}, v), t = v.t || "";
      if (!o.tone) { const k = toneOf(t); if (k) o.tone = k; }
      if (!o.p) { const r = PER_RE.find(([, re]) => re.test(t)); if (r) o.p = r[0]; }
      return o;
    });
  }

  /* ---------- Radha e himneve (seksioni «Himne bizantine»): një listë luhet njëra pas tjetrës ---------- */
  const BAD = "fs.music.bad";   // videot që nuk luhen (hequr/pa lejuar përshtatjen): anashkalohen kudo
  const bad = (() => { try { const b = JSON.parse(localStorage.getItem(BAD)); return new Set(Array.isArray(b) ? b.slice(-300) : []); } catch (e) { return new Set(); } })();
  const saveBad = () => { try { localStorage.setItem(BAD, JSON.stringify([...bad].slice(-300))); } catch (e) { /* */ } };
  let queue = null;   // { list, i, shuffle, order } — null = Mix/stacioni
  if (otaRestore?.queue) {
    const q = otaRestore.queue;
    if (Array.isArray(q.list) && Array.isArray(q.order) && q.list.length === q.order.length && Number.isInteger(q.i) && q.i >= 0 && q.i < q.order.length && q.order.every(i => Number.isInteger(i) && i >= 0 && i < q.list.length) && q.list[q.order[q.i]]?.id === state.video?.id) queue = q;
  }
  function otaSave() {
    try {
      let time = Number(otaRestore?.time) || 0;
      // «luan» por YouTube s'ka nisur ende (pa internet, pa lejen e zërit): s'ka ç'të ndërpritet, ruhet vetëm dëshira
      if (playing && ready && !state.video?.id) return false;
      if (ready && state.video) { try { time = Number(player.getCurrentTime()) || 0; } catch (_) { if (playing) return false; } }
      localStorage.setItem(OTA_MUSIC, JSON.stringify({ at: Date.now(), mode: state.mode, video: state.video, queue, time: Math.max(0, time), wanted: wantPlay && !userPaused }));
      return true;
    } catch (_) { return !playing && !queue && wantPlay && !userPaused; }
  }
  function otaCancel() { try { localStorage.removeItem(OTA_MUSIC); } catch (_) {} }
  const qEmit = () => queueListeners.forEach((fn) => { try { fn(queueInfo()); } catch (e) { /* */ } });
  const queueListeners = [];
  function queueInfo() { return queue ? { i: queue.i, n: queue.list.length, id: queue.order[queue.i] != null ? queue.list[queue.order[queue.i]].id : null, shuffle: queue.shuffle } : null; }
  function qOrder(q, keepFirst) {
    q.order = q.list.map((_, k) => k);
    if (q.shuffle) {
      for (let k = q.order.length - 1; k > 0; k--) { const j = rand(k + 1); [q.order[k], q.order[j]] = [q.order[j], q.order[k]]; }
      if (keepFirst != null) { const at = q.order.indexOf(keepFirst); q.order.splice(at, 1); q.order.unshift(keepFirst); q.i = 0; }
    } else if (keepFirst != null) q.i = keepFirst;
  }
  function qStep(d) {
    for (let k = 0; k < queue.list.length; k++) {
      queue.i += d;
      if (queue.i >= queue.order.length || queue.i < 0) {
        if (d > 0) { queue = null; qEmit(); return null; }   // mbaroi lista → vazhdon Mix-i
        queue.i = 0; return null;
      }
      const v = queue.list[queue.order[queue.i]];
      if (allowedToday(v) && !bad.has(v.id)) { state.cur = STATIONS[v.l] ? v.l : state.cur; return v; }
    }
    queue = null; qEmit(); return null;
  }
  function playList(list, start, opts) {
    const L = (list || []).filter((v) => v && v.id && allowedToday(v) && shqipOK(v) && !bad.has(v.id));
    if (!L.length) return;
    otaRestore = null;
    const at = start == null ? -1 : L.indexOf((list || [])[start]);
    queue = { list: L, i: -1, shuffle: !!(opts && opts.shuffle), isolated: !!(opts && opts.isolated), order: [] };
    qOrder(queue, at < 0 ? null : at);
    queue.i = at < 0 ? -1 : (queue.shuffle ? -1 : at - 1);
    userPaused = false; wantPlay = true; suspended = false;
    if (window.Radio && window.Radio.playing) window.Radio.stop(true);
    const v = qStep(1);
    if (!v) return;
    state.video = v; qEmit();
    if (ready) { try { player.unMute(); } catch (e) { /* */ } playVideo(v); } else { loadApi(); emit(); }
  }
  function setShuffle(on) {
    if (!queue) return;
    const cur = queue.order[queue.i];
    queue.shuffle = !!on; qOrder(queue, cur); qEmit();
  }
  function prev() {
    if (!queue) return;
    userPaused = false; wantPlay = true;
    let t = 0; try { t = ready ? player.getCurrentTime() : 0; } catch (e) { /* */ }
    if (t > 5 && state.video && allowedToday(state.video)) { try { player.seekTo(0, true); } catch (e) { /* */ } return; }
    const v = qStep(-1);
    if (v) { playVideo(v); qEmit(); }
  }
  function stopQueue() { if (queue) { queue = null; qEmit(); } }
  // performerët e fundit (jo i njëjti dy herë me radhë): çelësi = fusha c ose, pa të, kanali/koro e dalluar nga titulli
  const recentPerf = [];
  const perfKey = (v) => (v.c || "").toLowerCase();

  function pickLang() {
    if (state.mode !== "mix") return state.mode;
    let r = Math.random() * Object.values(MIX_WEIGHTS).reduce((a, b) => a + b, 0), acc = 0;
    for (const [k, w] of Object.entries(MIX_WEIGHTS)) { acc += w; if (r <= acc) return k; }
    return "sq";
  }

  // Të kremtet Zotërore dhe Hyjlindësore: atë ditë luhen vetëm himnet e së kremtes
  const FEAST_RE = {
    ipapandia: /Ipapand|Ndeshj|Υπαπαντ|Meeting of the Lord|Presentation of (Christ|the Lord)|Întâmpinarea|Сретени/i,
    ungjillezimi: /Ungjillëzim|Ευαγγελισμ|Annunciation|Buna Vestire|Благовещ/i,
    vaiet: /Vaie|Βαΐων|Palm Sunday|Floriil|Вербн|Вход Господень/i,
    ngjitja: /Ngjitj|Analips|Ανάληψ|Ascension|Înălțarea Domnului|Вознесени/i,
    pendikostia: /Pendikost|Pentikost|Πεντηκοστ|Pentecost|Rusalii|Троиц|Ευλογητός ει Χριστέ/i,
    shnderrimi: /Shndërrim|Shpërfytyr|Μεταμόρφωσ|Transfiguration|Schimbarea la Față|Преображени/i,
    fjetja: /Fjetj|Κοίμησ|Dormition|Adormirea|Успени/i,
    lindjahyj: /Lindja e Hyjlind|Γενέσιον|Γέννησις της Θεοτόκου|Nativity of the Theotokos|Nașterea Maicii|Рождество Богородиц/i,
    kryqi: /Lartësimi i Kryqit|Ύψωσ|Σώσον Κύριε|Exaltation|Elevation of the (Holy )?Cross|Înălțarea Sfintei Cruci|Воздвижени/i,
    hyrja: /Hyrja në Tempull|Εισόδια|Σήμερον του ευδοκίας|Entrance of the Theotokos|Entry of the Theotokos|Intrarea în Biseric|Введени/i,
  };
  function feastOf(date) {
    const d = atNoon(date || new Date()), md = (d.getMonth() + 1) * 100 + d.getDate();
    const off = Math.round((d - atNoon(pascha(d.getFullYear()))) / DAY);
    if (off === -7) return "vaiet"; if (off === 39) return "ngjitja"; if (off === 49) return "pendikostia";
    return { 202: "ipapandia", 325: "ungjillezimi", 806: "shnderrimi", 815: "fjetja", 908: "lindjahyj", 914: "kryqi", 1121: "hyrja" }[md] || null;
  }
  // Pas-kremtet: deri në dhënien e së kremtes, gjysma e himneve janë të së kremtes
  function afterOf(date) {
    const d = atNoon(date || new Date()), md = (d.getMonth() + 1) * 100 + d.getDate();
    const off = Math.round((d - atNoon(pascha(d.getFullYear()))) / DAY);
    if (off >= 40 && off <= 47) return "ngjitja"; if (off >= 50 && off <= 55) return "pendikostia";
    const R = [[203, 209, "ipapandia"], [326, 326, "ungjillezimi"], [807, 813, "shnderrimi"], [816, 823, "fjetja"], [909, 912, "lindjahyj"], [915, 921, "kryqi"], [1122, 1125, "hyrja"]];
    const r = R.find(([a, b]) => md >= a && md <= b);
    return r ? r[2] : null;
  }
  const NATIV_RE = /Krishti lind|Krishtlindj|Lindja e Krishtit|Christ is born|Christos Genn|Nativity of (Christ|our Lord|the Lord)|Χριστός γεννάται|Χριστουγ|Γέννησίς σου Χριστέ|Η Παρθένος σήμερον|Βηθλεέμ|Рождество Христово|Nașterea Domnului|ქრისტეშობ|საშობაო|შობის|შობამან|ميلاد|Christ is born|Georgian Orthodox Song for Christmas/i;
  const PARA_RE = /Paraklis|Παράκλησ|Παρακλητικ|Paraklesis|Paraclis|Πολλοίς συνεχόμενος|Υπερευλογημ/i;
  const KATAV_RE = /zbritësor|katavas|καταβασ|Χριστός γεννάται|Krishti lind/i;
  // Rregulli i tingujve: gjatë javës (deri të shtunën në mbrëmje) 50% himne të tingullit të javës,
  // 50% të shtatë tingujve të tjerë. Në Mix, himnet me tingull merren nga kori shqip, grek dhe athonit.
  function candidates(lang) {
    const L = liturgy();
    const hs = new Set(history);   // Set: kërkim O(1) edhe me katalog të madh
    const fresh = (catalog || []).filter((v) => !hs.has(v.id));
    const all = fresh.filter((v) => v.l === lang);
    const general = all.filter((v) => !v.p);
    if (lang === "gr") return all.filter((v) => !bad.has(v.id));   // nuk ndjek rregullat bizantine të tingujve dhe të së kremtes
    const pool = state.mode === "mix" ? fresh.filter((v) => v.l !== "gr") : all;
    const inLang = (arr) => { const a = arr.filter((v) => v.l === lang); return a.length >= 2 ? a : arr; };
    // 1) e kremte Zotërore/Hyjlindësore: vetëm himnet e saj
    const F = feastOf();
    if (F) { const fh = pool.filter((v) => FEAST_RE[F].test(v.t)); if (fh.length >= 2) return inLang(fh); }
    const A = afterOf();
    if (A && Math.random() < 0.5) { const fh = pool.filter((v) => FEAST_RE[A].test(v.t)); if (fh.length >= 2) return inLang(fh); }
    if (L.pre && Math.random() < L.pre) {
      const ch = pool.filter((v) => v.p === "krishtlindje" || NATIV_RE.test(v.t));
      const kat = ch.filter((v) => KATAV_RE.test(v.t));
      if (kat.length >= 2 && Math.random() < 0.6) return inLang(kat);
      if (ch.length >= 2) return inLang(ch);
    }
    if (L.para && Math.random() < 0.5) { const pk = pool.filter((v) => PARA_RE.test(v.t)); if (pk.length >= 2) return inLang(pk); }
    if (L.period) {
      const inP = (v) => v.p === L.period || (L.period === "theofania" && v.p === "krishtlindje");
      const p = state.mode === "mix" ? inLang(fresh.filter((v) => inP(v))) : all.filter(inP);
      if (p.length >= 3 && (L.sunday || Math.random() < 0.7)) return p;
    }
    // tingujt: çdo kor bizantin që ka himne me tingull (shqip, greqisht, Athos, rumanisht, anglisht, rusisht)
    // Mix, ditë jave: gjuha e zgjedhur pa himne me tingull (p.sh. koret ruse) → himnet e saj të përgjithshme, që të ketë larmi
    if (state.mode === "mix" && !L.sunday && !fresh.some((v) => v.tone && v.l === lang)) { const g = fresh.filter((v) => v.l === lang && !v.p); if (g.length) return g; }
    {
      const byz = state.mode === "mix" ? inLang(fresh.filter((v) => v.tone)) : all;
      const mine = byz.filter((v) => v.tone === L.tone && !v.p);
      const others = byz.filter((v) => v.tone && v.tone !== L.tone && !v.p);
      // 2) e diela: gjithë ditën vetëm tingulli i javës
      if (L.sunday && mine.length) return mine;
      // 3) gjatë javës: 50% tingulli i javës, 50% shtatë tingujt e tjerë
      if (Math.random() < 0.5) { if (mine.length) return mine; }
      else if (others.length) return others;
    }
    return general.length ? general : all;
  }

  function nextVideo() {
    if (queue) {
      const isolated = queue.isolated, q = qStep(1);
      if (q) { qEmit(); return q; }
      if (isolated) { wantPlay = false; userPaused = true; if (ready) { try { player.pauseVideo(); } catch (_) { /* */ } } return null; }
    }
    if (christmasOnly()) {
      const all = (catalog || []).filter(v => festiveAllowed(v) && !bad.has(v.id) && (state.mode === "mix" || v.l === state.mode));
      if (!all.length) return null;
      const hs = new Set(history);
      let pool = all.filter(v => !hs.has(v.id));
      // Repeat seasonal tracks rather than fall back to an unrelated hymn.
      if (!pool.length) {
        const reset = new Set(all.map(v => v.id));
        for (let i = history.length - 1; i >= 0; i--) if (reset.has(history[i])) history.splice(i, 1);
        pool = all;
      }
      const lang = pickLang(), preferred = pool.filter(v => v.l === lang);
      if (preferred.length) pool = preferred;
      const v = pool[rand(pool.length)];
      history.push(v.id); while (history.length > Math.max(40, XMAS_IDS.size)) history.shift();
      saveHist(); state.cur = STATIONS[v.l] ? v.l : state.cur;
      return v;
    }
    for (let k = 0; k < 4; k++) {
      const lang = pickLang();
      const pool = candidates(lang);
      if (pool.length) {
        const fresher = pool.filter((x) => !bad.has(x.id) && !(perfKey(x) && recentPerf.includes(perfKey(x))));   // pa performerin e 6 të fundit
        let pick = fresher.length ? fresher : pool;
        if (lang === "el" && Math.random() < 0.2) { const kb = pick.filter((x) => x.c === "Nikodimos Kabarnos"); if (kb.length) pick = kb; }   // Kabarnos dëgjohet qartë
        const v = pick[rand(pick.length)];
        if (perfKey(v)) { recentPerf.push(perfKey(v)); if (recentPerf.length > 6) recentPerf.shift(); }
        history.push(v.id);
        // pa përsëritje: mbahen mend deri 60% e katalogut (ruhen edhe pas rihapjes)
        while (history.length > Math.max(40, Math.floor((catalog || []).length * 0.6))) history.shift();
        saveHist();
        state.cur = STATIONS[v.l] ? v.l : lang;
        return v;
      }
    }
    history.splice(0, Math.ceil(history.length / 2)); saveHist();   // u dëgjuan pothuaj të gjitha: lirohen më të vjetrat
    const fallback = /^(sq|gr)$/.test(state.mode) ? (catalog || []).filter((v) => v.l === state.mode && !bad.has(v.id)) : (catalog || []).filter((v) => v.l !== "gr");
    return fallback[rand(fallback.length)] || null;
  }

  function playVideo(v) {
    if (!ready) return;
    if (christmasOnly() && !festiveAllowed(v)) {
      state.video = null; playing = false;
      try { player.pauseVideo(); } catch (_) {}
      emit("Nuk ka himn të Krishtlindjes në këtë listë."); return;
    }
    if (!v) return;
    state.video = v;
    try { player.loadVideoById(v.id); } catch (e) { /* */ }
    if (suspended || userPaused) setTimeout(() => { try { player.pauseVideo(); } catch (e) { /* */ } }, 300);
    emit();
  }

  /* ---------- Luajtësi i YouTube ---------- */
  // pa internet nuk provohet fare; pas dështimit: 15 s, 30 s, 1 min … deri në 5 min. Kur kthehet rrjeti: menjëherë
  addEventListener("online", () => { loadApi.next = 0; loadApi.fails = 0; if (wantPlay && !ready) loadApi(); });
  function loadApi() {
    if (!wantPlay || userPaused || suspended) return;   // vetëm pas një zgjedhjeje të muzikës
    if (window.YT && window.YT.Player) return create();
    if (loadApi.started || navigator.onLine === false || Date.now() < (loadApi.next || 0)) return;
    loadApi.started = true;
    window.onYouTubeIframeAPIReady = create;
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => { loadApi.started = false; emit("Pa internet — muzika nis vetë kur të lidhesh"); loadApi.fails = (loadApi.fails || 0) + 1; const ms = Math.min(15000 * 2 ** (loadApi.fails - 1), 300000); loadApi.next = Date.now() + ms - 50; setTimeout(loadApi, ms); };
    document.head.appendChild(s);
  }

  async function create() {
    if (player) return;
    await loadCatalog();
    if (player) return;
    const restored = otaRestore && state.video && allowedToday(state.video) ? otaRestore : null;
    const first = restored ? state.video : queue?.isolated && state.video && allowedToday(state.video) ? state.video : nextVideo();
    otaRestore = null;
    state.video = first;
    if (christmasOnly() && !first) { emit("Nuk ka himn të Krishtlindjes në këtë listë."); return; }
    player = new YT.Player("ytPlayer", {
      width: "100%", height: "100%",
      videoId: first ? first.id : undefined,
      playerVars: { autoplay: wantPlay && !userPaused && !suspended ? 1 : 0, start: restored ? Math.max(0, Math.floor(restored.time || 0)) : 0, playsinline: 1, rel: 0, controls: 0, iv_load_policy: 3, disablekb: 1 },
      events: {
        onReady(e) {
          ready = true; if (e && e.target && e.target.playVideo) player = e.target;   // lojtari i vërtetë vjen nga ngjarja
          try {
            if (wantPlay && !suspended && !userPaused) {
              if (!allowedToday(state.video) || (state.mode === "gr" && state.video?.l !== "gr")) {
                const v = nextVideo();
                if (v) playVideo(v);
              } else player.playVideo();
            } else player.pauseVideo();
          } catch (_) { /* rikuperohet te prekja e radhës */ }
          emit();
        },
        onStateChange(e) {
          ytState = e.data;
          playing = e.data === YT.PlayerState.PLAYING;
          if (playing && (!wantPlay || suspended || userPaused || (state.mode === "gr" && !state.video))) { try { player.pauseVideo(); } catch (x) { /* */ } playing = false; }
          if (playing) errors = 0;
          if (e.data === YT.PlayerState.ENDED && wantPlay && !userPaused && !suspended) playVideo(nextVideo());   // pa fund, 24/7
          emit();
        },
        onError(e) {
          const c = e && e.data;
          if ((c === 100 || c === 101 || c === 150 || c === 2) && state.video) { bad.add(state.video.id); saveBad(); }   // pa lejë përshtatjen / hequr → anashkalohet gjithmonë
          if (++errors < 25 && wantPlay && !userPaused && !suspended) setTimeout(() => { if (wantPlay && !userPaused && !suspended) playVideo(nextVideo()); }, 500);
        },
      },
    });
  }

  // Roja: nëse muzika ndalet vetë (rrjet, sistemi), e rinis — por jo kur luan radioja.
  setInterval(() => {
    if (!wantPlay || userPaused || suspended || (state.mode === "gr" && !state.video && ready)) return;
    if (christmasOnly() && !festiveAllowed(state.video) && ready) { playVideo(nextVideo()); return; }
    if (!ready) { loadApi(); return; }
    const S = window.YT && YT.PlayerState;
    if (S && ytState !== S.PLAYING && ytState !== S.BUFFERING) {
      try { player.playVideo(); } catch (e) { /* */ }
    }
  }, 4000);

  function title() {
    try { const d = ready && player.getVideoData(); if (d && d.title && (state.video ? d.video_id === state.video.id : state.mode !== "gr")) return d.title; } catch (e) { /* */ }
    return state.video?.t || (state.mode === "gr" ? STATIONS.gr.name : STATIONS[state.cur].name);
  }

  function contextLabel() {
    if (christmasOnly()) return "Krishtlindja · Vetëm himne të festës";
    if (state.video?.l === "gr") return "Këngë gregoriane";
    if (state.mode === "gr" && !state.video) return STATIONS.gr.name;
    const L = liturgy();
    if (L.period) return PERIOD_NAME[L.period];
    return (L.sunday ? "E diel · " : "Java · ") + TONE_NAME[L.tone];
  }

  function emit(note) {
    const st = state.video?.l === "gr" ? { label: "Latinisht", name: "Këngë gregoriane" } : STATIONS[state.cur];
    const t = title();
    const sub = note || (suspended && wantPlay && !userPaused ? "Radio Ngjallja po luan" : playing ? `${contextLabel()} · ${st.label}` : wantPlay && !userPaused ? "Po ngarkohet…" : "Shtyp Luaj për të nisur");
    if (!$("musicTitle") || !$("musicPlay")) return;   // paneli i muzikës ende pa u vizatuar
    $("musicTitle").textContent = t;
    if ($("musicSub")) $("musicSub").textContent = sub;
    const ctx = $("musicCtx");
    if (ctx) ctx.textContent = contextLabel();
    $("musicPlay").innerHTML = `<svg><use href="#i-${playing ? "pause" : "play"}"/></svg>`;
    $("musicPlay").setAttribute("aria-label", playing ? "Pauzë" : "Luaj");
    if ($("musicDisc")) $("musicDisc").classList.toggle("spinning", playing);
    if ("mediaSession" in navigator && window.MediaMetadata && !suspended) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: t, artist: st.name, album: contextLabel() });
      navigator.mediaSession.playbackState = playing ? "playing" : "paused";
    }
    listeners.forEach((fn) => fn({ title: t, station: st, playing }));
  }

  /* ---------- Radio Ngjallja ---------- */
  function suspend() {
    suspended = true;
    if (ready) { try { player.pauseVideo(); player.mute(); } catch (e) { /* */ } }
    emit();
  }
  function resume() {
    suspended = false;
    if (!wantPlay || userPaused) { emit(); return; }
    if (ready) { try { player.unMute(); } catch (e) { /* */ } }
    play();
  }

  function play() {
    if (window.Radio && window.Radio.playing) window.Radio.stop(true);   // zgjodhe muzikën → ndal radion
    suspended = false;
    wantPlay = true; userPaused = false;
    if (!ready) { loadApi(); emit(); return; }
    try { player.unMute(); } catch (e) { /* */ }
    if (christmasOnly() && !festiveAllowed(state.video)) playVideo(nextVideo());
    else if (ytState === -1 || ytState === 5 || !state.video) playVideo(state.video || nextVideo());
    else { try { player.playVideo(); } catch (_) { playVideo(state.video || nextVideo()); } }
  }
  function pause() { userPaused = true; if (ready) player.pauseVideo(); emit(); }
  function toggle() { if (playing) pause(); else if (state.mode === "gr" && !state.video) setMode("gr"); else play(); }
  function next() { userPaused = false; wantPlay = true; ready ? playVideo(nextVideo()) : play(); }

  // Një prekje ndërron stacionin edhe kur lista përkatëse mungonte në nisje.
  let selection = 0;
  function setMode(mode) {
    if (mode !== "mix" && !Object.prototype.hasOwnProperty.call(STATIONS, mode)) return;
    const token = ++selection;
    otaRestore = null;
    state.mode = mode; save(); queue = null; qEmit();
    document.querySelectorAll("#musicSheet [data-lang]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.lang === mode)));
    history.length = 0;
    if (window.Radio && window.Radio.playing) window.Radio.stop(true);
    suspended = false; userPaused = false; wantPlay = true; errors = 0;
    if (!catalog?.some((v) => v.l === "gr") && mode === "gr") {
      state.video = null; playing = false;
      if (ready) { try { player.pauseVideo(); } catch (_) { /* */ } }
      emit("Po ngarkohen këngët gregoriane…");
      Promise.all([loadCatalog(), loadGregorian(true)]).then(([, gr]) => {
        if (!catalog.some((v) => v.l === "gr") && gr.length) catalog = catalog.concat(enrich(gr));
        if (token !== selection || state.mode !== mode || queue || suspended || userPaused) return;
        if (!catalog.some((v) => v.l === "gr" && !bad.has(v.id))) {
          emit("Këngët gregoriane nuk u ngarkuan. Preke sërish butonin për të riprovuar.");
          return;
        }
        if (ready) {
          if (state.video?.l !== "gr") { try { player.unMute(); } catch (_) { /* */ } playVideo(nextVideo()); }
        } else loadApi();
      });
      return;
    }
    if (ready) { try { player.unMute(); } catch (e) { /* */ } playVideo(nextVideo()); }
    else loadApi();
    emit();
  }

  // Videoja mbetet në të njëjtin element, që kënga të mos rinisë pas hapjes/mbylljes.
  // Vetëm trupi poshtë saj lëviz; slot-i i videos nuk është pjesë e atij scroll-i.
  function placeVideo() {
    const panel = $("musicSheet"), disc = $("musicDisc"), slot = panel?.querySelector(".music-video-slot");
    if (!slot || !disc || panel.hidden) return;
    const {left, top, width, height} = slot.getBoundingClientRect();
    if (!width || !height) return;
    const vals = {x: left, y: top, w: width, h: height};
    for (const [k, v] of Object.entries(vals)) disc.style.setProperty("--music-" + k, v + "px");
  }
  function openSheet() {
    if ($("musicSheet").hidden) window.FSStatistika?.panel("muzika");
    $("musicSheet").hidden = false;
    placeVideo();
    const d = $("musicDisc"); d.classList.add("big"); d.setAttribute("aria-expanded", "true");
    emit();
  }
  function closeSheet() {
    $("musicSheet").hidden = true;
    const d = $("musicDisc"); d.classList.remove("big"); d.setAttribute("aria-expanded", "false");
  }

  function init() {
    document.querySelectorAll("#musicSheet [data-lang]").forEach((b) => {
      b.setAttribute("aria-checked", String(b.dataset.lang === state.mode));
    });
    $("musicPlay").addEventListener("click", toggle);
    $("musicNext").addEventListener("click", next);
    $("musicDisc").addEventListener("click", () => {
      if (!$("musicSheet").hidden) { closeSheet(); return; }
      openSheet();
      if (!wantPlay && !state.video) play();   // prekja e parë e vetë muzikës, jo e gjithë aplikacionit
    });
    $("musicSheet").addEventListener("click", (e) => {
      const station = e.target.closest("button[data-lang]");
      if (station) { e.stopPropagation(); setMode(station.dataset.lang); return; }
      if (e.target.id === "musicSheet" || e.target.closest('[data-act="close"]')) closeSheet();
    });
    const card = $("musicSheet").querySelector(".music-card");
    if (card && window.ResizeObserver) new ResizeObserver(placeVideo).observe(card);
    window.addEventListener("resize", placeVideo);
    window.visualViewport?.addEventListener("resize", placeVideo);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !$("musicSheet").hidden) closeSheet();
    });
    if ("mediaSession" in navigator) {
      try {
        navigator.mediaSession.setActionHandler("play", play);
        navigator.mediaSession.setActionHandler("pause", pause);
        navigator.mediaSession.setActionHandler("nexttrack", next);
        navigator.mediaSession.setActionHandler("previoustrack", () => { if (queue) prev(); else next(); });
      } catch (e) { /* */ }
    }
    // Në nisje të zakonshme nuk ngarkohet YouTube; ruajmë vetëm vazhdimin e kërkuar para një rifreskimi OTA.
    if (wantPlay && !userPaused && !suspended) loadApi();
    if (location.protocol === "file:") emit("Për muzikën hape me “Nis aplikacionin.bat”");
    else emit();
  }

  window.Music = {
    init, play, pause, toggle, next, openSheet, closeSheet, STATIONS, liturgy, TONE_NAME, PERIOD_NAME, otaSave, otaCancel,
    onChange(fn) { listeners.push(fn); },
    get justStarted() { return false; },
    suspend, resume, get suspended() { return suspended; },
    playList, prev, setShuffle, stopQueue, queueInfo, loadCatalog, isBad: (id) => bad.has(id),
    onQueue(fn) { queueListeners.push(fn); },
    get playingNow() { return playing; }, get current() { return state.video; },
    get wanted() { return wantPlay && !userPaused; },
    get player() { return player; },
  };
})();
