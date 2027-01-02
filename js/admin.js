/* =====================================================================
   Paneli i Adminit (Faza 5): autori, nga telefoni, shton, ndryshon ose fsheh çdo gjë dhe e publikon live.

   Shtresa admin: një skedar i vetëm te depoja live, data/admin/shtresa.json, që sinkronizimi nuk e prek kurrë.
   Ai mban vetëm ndryshimet (shtimet, ndryshimet, fshehjet); të dhënat burimore mbeten të paprekura, ndaj çdo
   fshehje kthehet. Aplikacioni e bashkon shtresën mbi të dhënat kur ngarkohen (load / liveJson te app.js).

   Ndryshimet e autorit ruhen së pari në telefon si «draft» (një listë veprimesh). «Publiko» lexon versionin e
   fundit nga GitHub, i riluan veprimet mbi të dhe e shkruan me sha-në e tij: po ndryshoi ndërkohë (409/422),
   provon sërish; pa rrjet, drafti mbetet dhe dërgohet vetë kur kthehet rrjeti. Asgjë nuk humbet.
   Çelësi i GitHub-it (fsa.ghtoken) e vendos vetëm autori në telefonin e vet («Lidhja me GitHub»); kodi nuk e ruan
   askund tjetër, nuk hyn në kopjen rezervë (vetëm «fs.*») dhe nuk shkruhet kurrë në log.
   Fotot ngarkohen te data/admin/img/; për ikonat ruhet formati origjinal kur lejon memoria, ose një kopje me rezolucion të lartë.
   ===================================================================== */
(() => {
  "use strict";
  const LIVE = "https://nelo1231.github.io/fjala-e-shenjte-live/";
  // Shtresa publike është e njëjtë në çdo pajisje; Git main është burimi autoritativ i botimit.
  const RAW = "https://raw.githubusercontent.com/Nelo1231/fjala-e-shenjte-live/", PUBLIC_NEWS = RAW + "main/";
  const publicArticleUrl = (id) => "https://fjala.pages.dev/share/lajmi/" + encodeURIComponent(id);
  const REPO = "Nelo1231/fjala-e-shenjte-live", TOK = "fsa.ghtoken";
  const FILE = "data/admin/shtresa.json", IMG_DIR = "data/admin/img/", IMG_OLD = "img/admin/";
  const API = "https://api.github.com/repos/" + REPO;
  const K_PUB = "fsa.adm.pub", K_OPS = "fsa.adm.ops", K_IMG = "fsa.adm.img.", K_WANT = "fsa.adm.want", K_DEL = "fsa.adm.dels", K_WHO = "fsa.adm.who";
  const MUAJT = ["janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor"];

  const ls = (k, v) => {
    try {
      if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null");
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v));
    } catch (e) { /* memorie plot */ }
    return null;
  };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const icon = (id) => `<svg><use href="#i-${id}"/></svg>`;
  const H = () => window.FSAdminHost || null;
  const toast = (m) => { const h = H(); if (h) h.toast(m); else console.log("[admin]", m); };
  const haptic = (p) => { try { H()?.haptic(p); } catch (e) { /* */ } };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const fmtDate = (s) => { const d = new Date(s); return isNaN(d) ? "" : `${d.getDate()} ${MUAJT[d.getMonth()]} ${d.getFullYear()}`; };
  const fmtWhen = (s) => { const d = new Date(s); return isNaN(d) ? "" : `${fmtDate(s)}, ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
  // programimi: elementi del vetëm pasi vjen ora e zgjedhur (bosh = menjëherë)
  const due = (nga) => !nga || !(Date.parse(nga) > Date.now());
  const localDT = (iso) => { const d = new Date(iso); if (!iso || isNaN(d)) return ""; const z = (x) => String(x).padStart(2, "0"); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}T${z(d.getHours())}:${z(d.getMinutes())}`; };
  const short = (t, n) => { t = String(t || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n).replace(/\s+\S*$/, "") + " …" : t; };

  /* ---------- Të dhënat që admini mund t'i prekë ---------- */
  // emri i skedarit → listat brenda tij, me çelësin e çdo elementi dhe fushat që redaktohen
  const DS = {
    kinema: { sec: "kinema", label: "Kinemaja", lists: { items: { key: (x) => x.id, title: (x) => x.titulli, sub: (x) => [x.viti, x.tipi, x.kategoria].filter(Boolean).join(" · "),
      href: (x) => "#/kinema/t/" + encodeURIComponent(x.id), add: true,
      fields: [["titulli", "Titulli", "text"], ["titulliOrigjinal", "Titulli origjinal", "text"], ["tipi", "Lloji", "list", ["film", "seri", "dokumentar"]],
        ["kategoria", "Kategoria", "cat"], ["viti", "Viti", "text"], ["gjuha", "Gjuha", "list", ["Shqip", "Dublim shqip", "Me titra shqip", "Anglisht"]],
        ["burimiEmri", "Burimi", "text"], ["pershkrimi", "Përshkrimi", "area"]] } } },
    lajme_bota: { sec: "gazetat", label: "Gazeta e ditës", lists: { items: { key: (x) => x.id || x.link, title: (x) => x.title, sub: (x) => [x.src, fmtDate(x.date)].filter(Boolean).join(" · "),
      fields: [["title", "Titulli", "text"], ["summary", "Përmbledhja", "area"], ["text", "Teksti", "area"], ["img", "Foto", "img"]] } } },
    vatikan: { sec: "gazetat", label: "Gazeta e Vatikanit", lists: { items: { key: (x) => x.link, title: (x) => x.title, sub: (x) => fmtDate(x.date),
      fields: [["title", "Titulli", "text"], ["ex", "Përmbledhja", "area"], ["img", "Foto", "img"]] } } },
    shkolla: { sec: "postime", label: "Postimet", lists: { posts: { key: (x) => x.id, title: (x) => x.title, sub: (x) => [x.src, fmtDate(x.date)].filter(Boolean).join(" · "),
      fields: [["title", "Titulli", "text"], ["text", "Teksti", "area"], ["img", "Foto", "img"]] } } },
    transmetimet: { sec: "postime", label: "Transmetimet", lists: { videos: { key: (x) => x.id, title: (x) => x.title, sub: (x) => fmtDate(x.date),
      fields: [["title", "Titulli", "text"]] } } },
    // Reels dhe Video te Kreu: kanali «alb_autori» brenda data/reels.json (shtresa e shton; kanalet «alb_…» dalin si shqip)
    reels: { sec: "video", label: "Reels dhe video", lists: {
      "shorts.alb_autori": { label: "Reels", key: (x) => x.id, title: (x) => x.title, sub: (x) => ["Reel", x.ch].filter(Boolean).join(" · "), yt: true, add: "Shto reel",
        fields: [["title", "Titulli", "text"], ["ch", "Kanali / burimi", "text"]] },
      "videos.alb_autori": { label: "Video", key: (x) => x.id, title: (x) => x.title, sub: (x) => ["Video", x.ch].filter(Boolean).join(" · "), yt: true, add: "Shto video",
        fields: [["title", "Titulli", "text"], ["ch", "Kanali / burimi", "text"]] } } },
  };
  DS.kinema.lists.items.add = "Shto film ose seri";
  // listat brenda një dokumenti: «items» ose rrugë me pikë («shorts.alb_autori»)
  const getP = (o, p) => p.split(".").reduce((a, k) => (a && typeof a === "object" ? a[k] : undefined), o);
  function setP(o, p, v) {
    const ks = p.split("."), last = ks.pop();
    let a = o;
    ks.forEach((k) => { a[k] = a[k] && typeof a[k] === "object" && !Array.isArray(a[k]) ? Object.assign({}, a[k]) : {}; a = a[k]; });
    a[last] = v;
  }
  const SECS = [
    // [id, titulli, ikona, ngjyra]
    ["lajme", "Lajme dhe artikuj", "news", "#BC563E"],
    ["video", "Reels dhe video", "video", "#a04a5a"],
    ["kinema", "Kinemaja", "film", "#676396"],
    ["gazetat", "Gazetat", "scroll", "#A26834"],
    ["postime", "Postime dhe transmetime", "video", "#396859"],
    ["ikonat", "Ikonat e ditës", "image", "#9a6b2f"],
    ["kartat", "Kartat dhe titujt", "list", "#8a5a83"],
    ["dyqani", "Dyqani dhe monedhat", "heart", "#b8860b"],
    ["programi", "Programi dhe njoftimet", "calendar", "#2f6f86"],
    ["permbajtja", "Tekste nga Word · Redakto kudo", "book", "#4f6b3a"],
    ["fshehur", "Të fshehurat", "lock", "#5d5a55"],
    ["historiku", "Historiku", "refresh", "#7b6a3a"],
    ["github", "Lidhja me GitHub", "gear", "#33383d"],
  ];
  const SEC_HREF = { programi: "#/autori-programi", permbajtja: "#/autori-permbajtja" };
  const TINTS = ["#BC563E", "#A26834", "#C99A3B", "#396859", "#2f6f86", "#676396", "#8a5a83", "#5d5a55"];
  const ICONS = ["book", "news", "scroll", "church", "candle", "cross", "dove", "lyre", "music", "film", "video", "calendar", "bell", "heart", "globe", "letter", "quote", "sun", "sunrise", "compass"];

  /* ---------- Shtresa: e publikuara + drafti ---------- */
  const empty = () => ({ v: 1, updated: "", lajme: [], dyqani: {}, ds: {}, karta: {}, kartaShto: [], ikona: { add: [], order: {}, hide: [] } });
  const okDoc = (d) => d && typeof d === "object" && !Array.isArray(d);
  const fix = (d) => { const o = Object.assign(empty(), okDoc(d) ? d : {}); o.ikona = Object.assign({ add: [], order: {}, hide: [] }, okDoc(o.ikona) ? o.ikona : {}); return o; };
  let pub = fix(ls(K_PUB));
  let ops = Array.isArray(ls(K_OPS)) ? ls(K_OPS) : [];
  let memo = null;
  const cur = () => memo || (memo = ops.length ? replay(pub, ops) : pub);

  function dsSlot(doc, n, p) {
    doc.ds[n] = doc.ds[n] || {};
    return (doc.ds[n][p] = Object.assign({ add: [], set: {}, hide: [] }, doc.ds[n][p] || {}));
  }
  function keyOf(n, p) { return (DS[n] && DS[n].lists[p] && DS[n].lists[p].key) || ((x) => x && (x.id || x.link)); }
  // një veprim i draftit mbi dokumentin (dokumenti është tashmë kopje)
  function step(doc, op) {
    switch (op.o) {
      case "lajm": {
        const i = doc.lajme.findIndex((a) => a.id === op.v.id);
        if (i >= 0) doc.lajme[i] = Object.assign({}, doc.lajme[i], op.v); else doc.lajme.unshift(Object.assign({ at: op.at }, op.v));
        break;
      }
      case "lajmDel": doc.lajme = doc.lajme.filter((a) => a.id !== op.k); break;   // (op.id është id-ja e veprimit)
      // fshirja e një elementi të shtuar nga autori (jo i burimit: ato vetëm fshihen)
      case "rm": { const s = dsSlot(doc, op.n, op.p), key = keyOf(op.n, op.p); s.add = s.add.filter((x) => key(x) !== op.k); delete s.set[op.k]; s.hide = s.hide.filter((k) => k !== op.k); break; }
      case "set": {
        const s = dsSlot(doc, op.n, op.p), key = keyOf(op.n, op.p), a = s.add.findIndex((x) => key(x) === op.k);
        if (a >= 0) s.add[a] = Object.assign({}, s.add[a], op.v); else s.set[op.k] = Object.assign({}, s.set[op.k] || {}, op.v);
        break;
      }
      case "add": { const s = dsSlot(doc, op.n, op.p), key = keyOf(op.n, op.p); s.add = s.add.filter((x) => key(x) !== key(op.v)); s.add.unshift(op.v); break; }
      case "unset": { const s = dsSlot(doc, op.n, op.p); delete s.set[op.k]; break; }
      case "hide": { const s = dsSlot(doc, op.n, op.p); s.hide = s.hide.filter((k) => k !== op.k); if (op.on) s.hide.push(op.k); break; }
      case "karta": {
        const v = Object.assign({}, doc.karta[op.r] || {}, op.v);
        Object.keys(v).forEach((k) => { if (v[k] === "" || v[k] == null || v[k] === false) delete v[k]; });
        if (Object.keys(v).length) doc.karta[op.r] = v; else delete doc.karta[op.r];
        break;
      }
      case "kartaShto": doc.kartaShto = doc.kartaShto.filter((c) => c.id !== op.v.id); if (!op.del) doc.kartaShto.push(op.v); break;
      // ikonat e ditës: shtimet e autorit, renditja e një dite dhe fshehjet (burimi nga Instagrami mbetet i paprekur)
      case "ikShto": doc.ikona.add = doc.ikona.add.filter((x) => x.id !== op.v.id); if (!op.del) doc.ikona.add.push(op.v); break;
      case "ikRend": if (op.ids && op.ids.length) doc.ikona.order[op.dita] = op.ids.slice(); else delete doc.ikona.order[op.dita]; break;
      case "ikFsheh": doc.ikona.hide = doc.ikona.hide.filter((k) => k !== op.k); if (op.on) doc.ikona.hide.push(op.k); break;
      // çmimet dhe shpërblimet e monedhave: çelësa «prices.ikona», «rewards.kungimi» → numër i plotë 0–1000
      case "dyqani": doc.dyqani = op.reset ? {} : Object.assign({}, okDoc(doc.dyqani) ? doc.dyqani : {}, op.v || {}); break;
      case "restore": return Object.assign(fix(clone(op.doc)), { updated: doc.updated });
      default: break;
    }
    return doc;
  }
  function replay(base, list) { let d = fix(clone(base)); list.forEach((op) => { d = step(d, op); }); return d; }
  function pushOp(op) {
    op.id = uid(); op.at = new Date().toISOString();
    ops.push(op); ls(K_OPS, ops); memo = null;
    refreshApp(namesOf(op));
  }
  const namesOf = (op) => (op.n ? [op.n] : op.o === "restore" ? Object.keys(DS) : /^ik/.test(op.o) ? ["ikonat"] : op.o === "dyqani" ? ["dyqani"] : []);

  /* ---------- Fotot: ikonat HD; fotot e tjera ≤1600 px; draftet ruhen në telefon deri në botim ---------- */
  const imgNow = {};   // fotot e sapo ngarkuara shihen menjëherë, para se GitHub Pages t'i shpërndajë
  const ownImg = (u) => typeof u === "string" && (u.startsWith(LIVE + IMG_DIR) || u.startsWith(LIVE + IMG_OLD));
  const imgUrl = (u) => {
    if (!ownImg(u)) return u;
    const path = u.slice(LIVE.length);
    if (imgNow[path]) return imgNow[path];
    const b = ls(K_IMG + path);
    return b ? `data:image/${/\.webp$/i.test(path) ? "webp" : /\.png$/i.test(path) ? "png" : "jpeg"};base64,` + b : u;
  };
  addEventListener("error", (e) => {
    const t = e.target;
    if (!(t instanceof HTMLImageElement) || t._admRaw || !ownImg(t.src)) return;
    t._admRaw = true; e.stopPropagation(); t.src = PUBLIC_NEWS + t.src.slice(LIVE.length);
  }, true);
  async function shrink(file, max, hd = false) {
    const url = URL.createObjectURL(file), im = new Image(); im.src = url;
    try { await im.decode(); } finally { setTimeout(() => URL.revokeObjectURL(url), 0); }
    const sc = Math.min(1, (max || 1600) / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(im.naturalWidth * sc)); cv.height = Math.max(1, Math.round(im.naturalHeight * sc));
    const cx = cv.getContext("2d");
    cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height);   // PNG me tejdukshmëri: sfond i bardhë, jo i zi
    cx.drawImage(im, 0, 0, cv.width, cv.height);
    let q = hd ? 0.94 : 0.85, blob = null;
    const budget = hd ? 1200e3 : 700e3;
    do { blob = await new Promise((r) => cv.toBlob(r, "image/jpeg", q)); q -= hd ? 0.06 : 0.1; } while (blob && blob.size > budget && q > (hd ? 0.65 : 0.5));
    if (hd && blob && blob.size > budget && max > 2200) return shrink(file, 2200, true);
    return blob;
  }
  const b64Blob = (blob) => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(",")[1]); fr.onerror = rej; fr.readAsDataURL(blob); });
  async function takePhoto(file, hd = false) {
    const originalOk = hd && /^(image\/(?:jpeg|png|webp))$/i.test(file.type) && file.size > 0 && file.size <= 1200e3;
    let blob = originalOk ? file : await shrink(file, hd ? 3200 : 1600, hd);
    const save = async () => {
      if (!blob || !blob.size) throw new Error("foto");
      const ext = /png/i.test(blob.type) ? "png" : /webp/i.test(blob.type) ? "webp" : "jpg";
      const path = `${IMG_DIR}${todayIso().slice(0, 7)}/${uid()}.${ext}`, b = await b64Blob(blob);
      ls(K_IMG + path, b);
      if (!ls(K_IMG + path)) return "";
      const pend = ls("fsa.adm.imgs") || []; pend.push(path); ls("fsa.adm.imgs", pend);
      if (!(ls("fsa.adm.imgs") || []).includes(path)) { ls(K_IMG + path, null); return ""; }
      imgNow[path] = URL.createObjectURL(blob);
      return LIVE + path;
    };
    let url = await save();
    if (!url && hd) { blob = await shrink(file, 1600, false); url = await save(); if (url) toast("Memoria e draftit është e kufizuar; kjo ikonë u ruajt në 1600 px."); }
    if (!url) throw new Error("memoria");
    return url;
  }
  // fotot e autorit që nuk i përdor më askush: fshihen nga GitHub në publikimin e radhës
  const imgsIn = (doc) => { const s = JSON.stringify(doc || {}), out = new Set(), rx = /https:\/\/nelo1231\.github\.io\/fjala-e-shenjte-live\/((?:data\/admin\/img|img\/admin)\/[^"\\]+)/g; let m; while ((m = rx.exec(s))) out.add(m[1]); return out; };
  // vetëm shënohen; «Publiko» i fshin pasi shkruhet shtresa, dhe kurrë po t'i përdorë ende diçka (p.sh. drafti u kthye)
  function dropImgs(urls) {
    const dels = ls(K_DEL) || [];
    (urls || []).filter(ownImg).map((u) => u.slice(LIVE.length)).forEach((p) => { if (!dels.includes(p)) dels.push(p); });
    ls(K_DEL, dels.length ? dels : null);
  }

  /* ---------- Bashkimi mbi të dhënat (thirret nga app.js) ---------- */
  function applyTo(doc, name, src) {
    if (name === "dyqani") {
      const o = doc.dyqani;
      if (!okDoc(o) || !Object.keys(o).length || !okDoc(src)) return src;
      const out = clone(src); out.prices = out.prices || {}; out.rewards = out.rewards || {};
      const dOK = (v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v);
      Object.entries(o).forEach(([k, v]) => {
        const [g, n, f] = k.split(".");
        if ((g === "prices" || g === "rewards") && n && Number.isInteger(v) && v >= 0 && v <= 1000) out[g][n] = v;
        else if (g === "discount") { out.discount = out.discount || {}; if (n === "percent" && Number.isInteger(v) && v >= 0 && v <= 100) out.discount.percent = v; else if ((n === "from" || n === "to") && dOK(v)) out.discount[n] = v; }
        else if (g === "sale" && n && f) { out.sale = out.sale || {}; const s = (out.sale[n] = out.sale[n] || {}); if (f === "price") { if (v === "") delete s.price; else if (Number.isInteger(v) && v >= 0 && v <= 1000) s.price = v; } else if ((f === "from" || f === "to") && dOK(v)) s[f] = v; }
      });
      return out;
    }
    const D = doc.ds && doc.ds[name];
    if (!D || !src || typeof src !== "object" || Array.isArray(src)) return src;
    let out = src;
    Object.entries(D).forEach(([p, o]) => {
      if (!o) return;
      const key = keyOf(name, p), b0 = getP(src, p), base = Array.isArray(b0) ? b0 : null;
      const adds = Array.isArray(o.add) ? o.add : [], hide = new Set(o.hide || []), set = o.set || {};
      if (!base && !adds.length) return;
      if (b0 != null && !base) return;   // formë e panjohur: burimi mbetet i paprekur
      const addK = new Set(adds.map(key));
      const pic = (x) => (x && ownImg(x.img) ? Object.assign({}, x, { img: imgUrl(x.img) }) : x);
      const kept = (base || []).filter((x) => x && !hide.has(key(x)) && !addK.has(key(x))).map((x) => { const s = set[key(x)]; return s ? pic(Object.assign({}, x, s)) : x; });
      const fresh = adds.filter((x) => x && !hide.has(key(x)) && due(x._nga)).map((x) => pic(Object.assign({}, x, set[key(x)] || {})));
      if (out === src) out = Object.assign({}, src);
      setP(out, p, fresh.concat(kept));
    });
    return out;
  }
  const apply = (name, src) => { try { return applyTo(["lajme_bota","vatikan"].includes(name) && !location.hash.startsWith("#/autori-admin") ? pub : cur(), name, src); } catch (e) { console.warn("[admin]", e); return src; } };

  /* ---------- Leximi i shtresës për të gjithë: pa cache kur ka rrjet; kopja e fundit për offline ---------- */
  // Shenja e versionit (FSOta.head, disa bajt) thotë nëse ka ndryshim; skedari merret vetëm atëherë, me adresën e atij versioni,
  // që nuk vonohet kurrë. Pa shenjën: adresat e zakonshme, me pyetjen «a ndryshoi?» (ETag), pa e shkarkuar sërish kot.
  const K_SHA = "fsa.adm.sha";
  let syncAt = 0, syncPending = null, gotSha = ls(K_SHA) || "";
  async function fetchPub(sha) {
    for (const base of [sha && RAW + sha + "/", PUBLIC_NEWS, LIVE, "https://fjala.pages.dev/"].filter(Boolean)) {
      const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 12000);
      try {
        const r = await fetch(base + FILE, { cache: "no-cache", credentials: "omit", signal: ctl.signal });
        if (!r.ok) continue;
        const doc = await r.json();
        if (!doc || doc.v !== 1 || !Array.isArray(doc.lajme) || (pub.updated && (!doc.updated || doc.updated < pub.updated))) continue;
        return { doc: fix(doc), exact: base === RAW + sha + "/" };
      } catch (_) {} finally { clearTimeout(tm); }
    }
    return null;
  }
  // true = shtresa është ajo e versionit të fundit; false = provohet sërish në pyetjen tjetër
  function sync(force) {
    if (syncPending) return syncPending;
    if (!force && (document.hidden || navigator.onLine === false)) return Promise.resolve(false);
    syncPending = (async () => {
      const sha = (await window.FSOta?.head?.()) || "";
      if (sha && sha === gotSha && pub.updated) return true;
      if (!sha && !force && Date.now() - syncAt < 25e3) return false;
      const j = await fetchPub(sha);
      if (!j) return false;
      syncAt = Date.now();
      setPub(j.doc);
      if (j.exact) { gotSha = sha; ls(K_SHA, sha); }
      return !!j.exact;
    })().catch(() => false).finally(() => { syncPending = null; });
    return syncPending;
  }
  function setPub(j) {
    const before = pub, other = (a, b) => JSON.stringify(a || null) !== JSON.stringify(b || null);
    if (!other(j, before)) return;
    pub = j; ls(K_PUB, j); memo = null;
    const names = Object.keys(DS).filter((n) => other((before.ds || {})[n], (j.ds || {})[n]));
    const lajme = other(before.lajme, j.lajme), ikona = other(before.ikona, j.ikona), karta = other(before.karta, j.karta) || other(before.kartaShto, j.kartaShto), dyq = other(before.dyqani, j.dyqani);
    const h = H(); try { h?.reset(names); } catch (e) { /* */ }
    if (lajme) { names.push("lajme_bota"); window.dispatchEvent(new CustomEvent("fs-live", { detail: { name: "lajme_bota" } })); }
    if (names.includes("reels") || names.includes("kinema")) window.dispatchEvent(new CustomEvent("fs-live", { detail: { name: "reels" } }));
    if (ikona) window.dispatchEvent(new Event("fs-ikonat"));
    after();
    // faqja e hapur rivizatohet vetë vetëm kur ndryshimi e prek, pa lëvizur lexuesin nga vendi
    const [v, id] = location.hash.replace(/^#\/?/, "").split("/"), art = (d) => (d.lajme || []).find((a) => a && a.id === decodeURIComponent(id || ""));
    if (/^autori-admin/.test(v)) return;
    const hit = v === "lajmi" ? other(art(before), art(j)) : names.some((n) => (VIEWS[n] || []).includes(v)) || karta && /^(lexo|shpirti|kisha|)$/.test(v) || ikona && /^ikona/.test(v) || dyq && /^(dyqani|monedhat|arritjet)$/.test(v);
    if (hit && h?.soon) h.soon();
  }
  // pas çdo ndryshimi: të dhënat e prekura rilexohen; faqja që shihet rivizatohet vetëm po varet prej tyre
  const VIEWS = { kinema: ["kinema"], lajme_bota: ["lajme", "gazeta", "kisha"], vatikan: ["vatikani", "gazeta"], shkolla: ["shkolla", "kisha"], transmetimet: ["transmetime"], reels: [] };
  function refreshApp(names, preserveReader) {
    const h = H(); if (!h) return;
    try { h.reset(names || []); } catch (e) { /* */ }
    const v = location.hash.replace(/^#\/?/, "").split("/")[0];
    if (/^autori-admin/.test(v) || (preserveReader && v === "lajmi")) return;
    if ((names || []).some((n) => (VIEWS[n] || []).includes(v)) || v === "lajmi") h.route(); else after();
  }

  /* ---------- Pamja për të gjithë: lajmet tona, kartat ---------- */
  const newsBody = (a) => {
    const norm = (v) => String(v || "").normalize("NFKC").replace(/[\s*#_]+/g, " ").trim().toLowerCase();
    const body = norm(a?.teksti), title = norm(a?.titulli);
    return !!body && body !== title && !/^(?:redaksia e fjalës së shenjtë|burimi\s*:.*)$/.test(body);
  };
  const news = () => (pub.lajme || []).filter((a) => a && a.id && a.titulli && newsBody(a) && !a.hid && due(a.nga)).sort((a, b) => String(b.nga || b.data || b.at || "").localeCompare(String(a.nga || a.data || a.at || "")));
  function newsCard(a) {
    const img = a.foto ? imgUrl(a.foto) : "";
    return `<a class="adm-nc" href="#/lajmi/${encodeURIComponent(a.id)}">${img ? `<span class="adm-nc-ph"><img src="${esc(img)}" alt="" loading="lazy" decoding="async"></span>` : ""}
      <span class="adm-nc-b"><small>${esc(fmtDate(a.nga || a.data || a.at))}${(a.fotot || []).length ? ` · ${(a.fotot || []).length + (a.foto ? 1 : 0)} foto` : ""}</small><b>${esc(a.titulli)}</b>${a.teksti ? `<span>${esc(short(a.teksti, 150))}</span>` : ""}</span></a>`;
  }
  let dueT = 0;
  function wakeAtNext() {
    clearTimeout(dueT);
    const d = cur(), t = [...(d.lajme || []).flatMap((a) => [a.nga, a.pin]), ...Object.values(d.ds || {}).flatMap((P) => Object.values(P || {}).flatMap((o) => (o.add || []).map((x) => x._nga)))]
      .map((x) => Date.parse(x || "")).filter((x) => x > Date.now()).sort((a, b) => a - b)[0];
    if (t && t - Date.now() < 864e5) dueT = setTimeout(() => refreshApp(Object.keys(DS)), t - Date.now() + 500);
  }
  // «Lajmet tona» nuk futen më te Kisha: lajmet shihen vetëm te Kreu → Lajmet; këtu hiqet çdo mbetje
  function injectNews() {
    const h = H(); if (!h) return;
    const [lp] = h.panes();
    lp.querySelectorAll(".adm-news").forEach((x) => x.remove());
  }
  /* ---------- Pamja e artikullit (e njëjta me lajmet e tjera), fiksimi 24 orë, dritarja e plotë ---------- */
  const pinOn = (a) => !!a && Date.parse(a.pin || "") > Date.now();
  const pinLeft = (a) => { const ms = Date.parse(a.pin || "") - Date.now(), h = Math.floor(ms / 36e5), m = Math.max(1, Math.ceil((ms % 36e5) / 6e4)); return h ? `${h} o ${m} min` : `${m} min`; };
  // **trash** dhe *pjerrët*, pasi teksti të jetë ikur
  const inl = (t) => esc(t).replace(/\*\*([^*\n]+?)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, "$1<em>$2</em>");
  // si te smartBody i app.js: paragrafi i parë i gjatë = hyrja (sm-lead me shkronjë të madhe), rresht i shkurtër pa pikë = nëntitull (sm-h), citat (sm-q)
  function artBody(text, chantLayout, highlightQuestions = false) {
    const ps = String(text || "").replace(/\r/g, "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    let src = "";
    if (ps.length) {
      const L = ps[ps.length - 1].split("\n"), last = L[L.length - 1].trim();
      if (/^Burimi\s*:/i.test(last)) { src = last.replace(/^Burimi\s*:\s*/i, "").trim(); L.pop(); const rest = L.join("\n").trim(); if (rest) ps[ps.length - 1] = rest; else ps.pop(); }
    }
    let lead = false;
    const br = (x) => {
      if (!highlightQuestions) return inl(x).replace(/\n/g, "<br>");
      // Vetëm fjalitë pyetëse, jo i gjithë paragrafi: teksti burimor mbetet i paprekur.
      return String(x).split(/(?<=[.!?…])(?=\s|$)/u).map((part) => {
        const q = /^(\s*)([\s\S]*?\?)(\s*)$/.exec(part);
        return q && q[2] ? inl(q[1]) + '<span class="adm-question">' + inl(q[2]) + '</span>' + inl(q[3]) : inl(part);
      }).join("").replace(/\n/g, "<br>");
    };
    let inHymn = false;
    const html = ps.map((p, i) => {
      if (chantLayout) {
        const part = /^\*\*(Përlëshorja(?: në mbyllje)?|Ndenjësoret, grupi i tretë|Himnet e Pasvargjeve|Vargëzimet e Lavdërimeve)\*\*$/.exec(p);
        if (part) { inHymn = true; return `<h3 class="sm-h">${esc(part[1])}</h3>`; }
        if (/^\*\*[^*\n]+\*\*$/.test(p)) inHymn = false;
        if (inHymn && /^\*Ting\.[^\n*]+\*\n\*[^ \n*][^\n*]*\*$/.test(p)) {
          return `<p style="text-align:center!important;text-align-last:center!important;text-indent:0!important;color:#af4239;font-style:italic"><em>${p.split("\n").map((line) => esc(line.slice(1, -1))).join("<br>")}</em></p>`;
        }
        if (p === "*Redaksia e Fjalës së Shenjtë*") inHymn = false;
        if (inHymn) return `<p style="text-align:justify!important;text-align-last:auto!important;text-indent:1.2em!important">${br(p)}</p>`;
      }
      const flat = p.replace(/\s*\n\s*/g, " "), plain = flat.replace(/\*+/g, "").trim(), noEnd = !/[.!?:;,…»”"]$/.test(plain);
      const strongOnly = /^\*\*[^*]+\*\*$/.test(flat);
      if (i > 0 && plain && noEnd && ((plain.length < 80 && ps[i + 1]) || (strongOnly && plain.length <= 90))) return `<h3 class="sm-h">${esc(plain)}</h3>`;
      if (/^[«“"„]/.test(flat) && /[»”"](?:\s*\([^)]{2,40}\))?[.]?$/.test(flat) && flat.length < 700) return `<p class="sm-q">${br(p)}</p>`;
      if (!lead && plain.length > 80) {
        lead = true;
        const m = p.match(/^([«»"“”„'‘’(\[—–-]*\s*)(\p{L})/u);
        return m ? `<p class="sm-lead no-fl"><span class="dc">${esc(m[1].replace(/\s+/g, "") + m[2])}</span>${br(p.slice(m[0].length))}</p>` : `<p class="sm-lead no-fl">${br(p)}</p>`;
      }
      return `<p>${br(p)}</p>`;
    }).join("");
    return { html, src };
  }
  function newsPhotoKey(u) {
    if (!u) return "";
    try {
      const p = new URL(u, location.href), host = p.hostname.toLowerCase().replace(/^www\./,"");
      let path = decodeURIComponent(p.pathname);
      // Wikimedia: origjinali dhe të gjitha miniaturat kanë të njëjtin skedar.
      if (host === "upload.wikimedia.org" && path.includes("/thumb/")) path = path.replace("/thumb/","/").replace(/\/[^/]+$/,"");
      path = path.replace(/-(?:\d+x\d+|scaled)(?=\.\w+$)/i,"").replace(/\/image_\d+x\d*_/, "/image_");
      if (host === "fjala.pages.dev" || host === "nelo1231.github.io") return "app:" + path.replace(/^\/fjala-e-shenjte-live(?=\/)/,"");
      return host + path;
    } catch (_) { return String(u).split(/[?#]/)[0]; }
  }

  // Krediti i kopertinës: vetëm dëshmia për fotografinë konkrete, pa marrë të dhënat e një fotoje tjetër të albumit.
  const safePhotoHref = (value) => {
    if (typeof value !== "string" || !/^https:\/\//i.test(value.trim())) return "";
    try { const u = new URL(value); return u.protocol === "https:" && !u.username && !u.password && !u.port ? u.href : ""; } catch (_) { return ""; }
  };
  function creditPhotoKey(value) {
    if (!value) return "";
    try {
      const u = new URL(value, location.href), host = u.hostname.toLowerCase();
      if (host === "thumb.wikimedia.org" || host === "upload.wikimedia.org") {
        let path = decodeURIComponent(u.pathname);
        if (path.includes("/thumb/")) path = path.replace("/thumb/", "/").replace(/\/[^/]+$/, "");
        return "wikimedia:" + path;
      }
    } catch (_) {}
    return newsPhotoKey(value);
  }
  function photoCredit(a) {
    if (!a || !a.foto) return null;
    const k = creditPhotoKey(a.foto);
    const record = (Array.isArray(a.fotoKredite) ? a.fotoKredite : []).find(c => c && c.file && creditPhotoKey(c.file) === k) || {};
    const str = v => typeof v === "string" ? v.trim() : "";
    const credit = str(a.fotoKredi), author = str(record.author);
    const source = safePhotoHref(record.source) || safePhotoHref(a.fotoBurimi);
    const licenseUrl = safePhotoHref(record.licenseUrl) || safePhotoHref(a.fotoLicenca);
    let license = str(record.license);
    if (!license && licenseUrl) {
      const u = new URL(licenseUrl);
      if (u.hostname === "creativecommons.org") {
        const m = u.pathname.match(/^\/licenses\/(by(?:-nc)?(?:-nd|-sa)?)\/(\d+(?:\.\d+)?)(?:\/([a-z]{2}))?(?:\/|$)/i);
        if (m) license = "CC " + m[1].toUpperCase() + " " + m[2] + (m[3] ? " " + m[3].toUpperCase() : "");
        else if (/^\/publicdomain\/zero\/1\.0\//.test(u.pathname)) license = "CC0 1.0";
        else if (/^\/publicdomain\/mark\/1\.0\//.test(u.pathname)) license = "PDM 1.0";
      }
    }
    if (!credit && !author && !source && !license && !licenseUrl) return null;
    return { title: str(record.title), credit, author, source, license, licenseUrl, file: safePhotoHref(a.foto) || safePhotoHref(record.file) };
  }
  const creditIcon = '<span aria-hidden="true">i</span>';
  function photoCreditButton(c, feed) {
    return c ? `<button type="button" class="news-photo-info" aria-label="Informacioni i fotografisë" aria-haspopup="dialog" ${feed ? 'data-nr="photo-info"' : 'data-adm-photo-credit="' + esc(JSON.stringify(c)) + '"'}>${creditIcon}</button>` : "";
  }
  function showPhotoCredit(c, trigger) {
    if (!c) return;
    const link = (u, label) => { const href = safePhotoHref(u); return href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>` : ""; };
    const row = (label, html) => `<div class="news-photo-row"><dt>${esc(label)}</dt><dd>${html}</dd></div>`;
    const sourceHref = safePhotoHref(c.source);
    const body = `<dl class="news-photo-rows">${c.title ? row("Fotografia", esc(c.title)) : ""}${c.author ? row("Autori", esc(c.author)) : ""}
      ${c.credit ? row("Krediti", esc(c.credit)) : ""}
      ${row("Burimi", link(sourceHref, sourceHref ? new URL(sourceHref).hostname : "") || "Nuk është shënuar")}
      ${row("Licenca", link(c.licenseUrl, c.license || "Shiko kushtet") || (c.license ? esc(c.license) : "Nuk është shënuar"))}
      ${link(c.file, "Hap fotografinë") ? row("Skedari", link(c.file, "Hap fotografinë")) : ""}</dl>`;
    const d = document.createElement("dialog");
    if (typeof d.showModal !== "function") {
      const o = overlay(`<div class="news-photo-fallback"><h2>Informacioni i fotografisë</h2>${body}</div>`, "news-photo-legacy");
      o.el.setAttribute("aria-label", "Informacioni i fotografisë"); o.el.querySelector(".adm-ov-x")?.focus(); return;
    }
    d.className = "news-photo-dialog"; d.setAttribute("aria-label", "Informacioni i fotografisë");
    d.innerHTML = `<header><h2>Informacioni i fotografisë</h2><button type="button" class="news-photo-close" aria-label="Mbyll">×</button></header>${body}`;
    document.body.appendChild(d);
    const close = () => { if (d.open) d.close(); };
    const restore = () => { removeEventListener("hashchange", close); d.remove(); if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true }); };
    d.addEventListener("close", restore, { once: true });
    d.querySelector(".news-photo-close").addEventListener("click", close);
    d.addEventListener("click", e => { if (e.target === d) close(); });
    addEventListener("hashchange", close, { once: true });
    try { d.showModal(); d.querySelector(".news-photo-close").focus({ preventScroll: true }); } catch (_) { restore(); }
  }
  function albumHtml(a) {
    // Kopertina shfaqet vetëm sipër; albumi përmban vetëm fotografitë e tjera.
    const seen = new Set(a.foto ? [newsPhotoKey(a.foto)] : []);
    const photos = (Array.isArray(a.fotot) ? a.fotot : []).filter(u => { const k = newsPhotoKey(u); if (!k || seen.has(k)) return false; seen.add(k); return true; }).map(imgUrl);
    if (!photos.length) return "";
    const previews = photos.slice(0, 3);
    return `<section class="adm-album" aria-label="Albumi i fotografive"><button class="adm-album-btn" type="button" data-adm-album="${esc(JSON.stringify(photos))}" aria-label="Hap albumin, ${photos.length} fotografi"><span class="adm-album-visual" aria-hidden="true">${previews.map((u,i)=>`<img src="${esc(u)}" alt="" loading="lazy" decoding="async" style="--n:${i}">`).join("")}</span><span class="adm-album-meta"><span class="adm-album-count">${icon("image")} ${photos.length} fotografi</span><span class="adm-album-title">Albumi i fotografive</span><span class="adm-album-open">${icon("next")} Shiko të gjitha</span></span></button></section>`;
  }
  function newsVideoParts(a) {
    const p = a && a.videoParts;
    return Array.isArray(p) && p.length === 2 && p.every((x,i) => typeof x === "string" && /^media\/lajme\/[a-z0-9-]+\.mp4\.part[01]$/.test(x) && x.endsWith(String(i))) && p[0].slice(0,-1) === p[1].slice(0,-1) ? p : null;
  }
  // Original MP4, stored as two lossless byte ranges solely for the publication limit.
  async function attachNewsVideo(video, parts, play, status) {
    if (!video || !newsVideoParts({videoParts:parts})) throw new Error("video");
    if (video.dataset.loading || video.src) return;
    video.dataset.loading = "1";
    const abort = new AbortController(); let objectUrl = "";
    const observer = new MutationObserver(() => {
      if (video.isConnected) return;
      abort.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); observer.disconnect();
    });
    observer.observe(document.body,{childList:true,subtree:true});
    try {
      if (status) status.textContent = "Po ngarkohet videoja HD…";
      const roots = ["https://fjala.pages.dev/", LIVE];
      let buf;
      for (const root of roots) {
        try {
          buf = await Promise.all(parts.map(async p => {
            const r = await fetch(root+p,{signal:abort.signal});
            if(!r.ok) throw new Error("video "+r.status);
            return r.arrayBuffer();
          })); break;
        } catch(e) { if(abort.signal.aborted) throw e; }
      }
      if(!buf || !video.isConnected) throw new Error("video");
      objectUrl=URL.createObjectURL(new Blob(buf,{type:"video/mp4"}));
      video.src=objectUrl; video.load();
      if(status) status.textContent="";
      if((typeof play === "function" ? play() : play) && video.isConnected && !document.hidden) {
        try { await video.play(); } catch (_) { /* native controls permit manual playback */ }
      }
    } catch(e) {
      if(!abort.signal.aborted && status) status.textContent="Videoja nuk u ngarkua. Prek sërish për ta provuar.";
      observer.disconnect(); if(objectUrl) URL.revokeObjectURL(objectUrl);
      throw e;
    } finally { delete video.dataset.loading; }
  }
  function newsVideoHtml(a) {
    const parts=newsVideoParts(a); if(!parts)return "";
    return `<section class="adm-news-video" style="margin:16px auto;max-width:620px" aria-label="Videoja e mesazhit"><button type="button" class="btn" data-adm-video="${esc(JSON.stringify(parts))}" style="width:100%"><span>▶ Shiko mesazhin e plotë në HD</span></button><video controls playsinline preload="none" hidden style="width:100%;max-height:68vh;object-fit:contain;background:#000;border-radius:12px"></video><p data-adm-video-status role="status" style="text-align:center"></p></section>`;
  }
  function wireNewsVideo(root) {
    root.querySelectorAll("[data-adm-video]").forEach(b=>b.onclick=async()=>{
      const section=b.closest(".adm-news-video"), video=section.querySelector("video"), status=section.querySelector("[data-adm-video-status]");
      video.hidden=false; b.disabled=true;
      try { await attachNewsVideo(video,JSON.parse(b.dataset.admVideo),true,status); b.hidden=true; }
      catch(e){video.hidden=true;} finally{b.disabled=false;}
    });
  }
  function artHtml(a, extra) {
    const img = a.foto ? imgUrl(a.foto) : "", b = artBody(a.teksti, a.id === "red-20261215-simpoziumi-elefteri-vlore", a.id === "red-20261225-fjala-kur-perjetesia-hyri-ne-kohe"), srcT = b.src || String(a.burimi || "").trim();
    const credit = img ? photoCredit(a) : null;
    return `<article class="article adm-art">${img ? `<div class="art-hero${credit ? " news-photo-hero" : ""}" style="background-image:url('${esc(img)}')">${photoCreditButton(credit, false)}</div>` : ""}
      <p class="news-date">${esc(fmtDate(a.nga || a.data || a.at))}</p><h1 class="art-title">${esc(a.titulli || "")}</h1>
      ${newsVideoHtml(a)}
      <div class="art-body" lang="sq">${b.html}</div>
      ${albumHtml(a)}
      ${srcT ? `<p class="art-src art-cite">${icon("globe")}<span>Burimi: ${esc(srcT)}</span></p>` : ""}${extra || ""}</article>`;
  }
  // dritare mbi gjithçka: mbyllet me prekje, me «×», Escape ose butonin «mbrapa» të telefonit
  function overlay(html, cls) {
    const o = document.createElement("div");
    o.className = "adm-ov " + (cls || ""); o.setAttribute("role", "dialog");
    o.innerHTML = `<button class="adm-ov-x" type="button" aria-label="Mbyll">${icon("close")}</button><div class="adm-ov-b">${html}</div>`;
    document.body.appendChild(o);
    let done = false;
    const close = (fromNav) => {
      if (done) return; done = true; o.remove();
      removeEventListener("popstate", onNav); removeEventListener("hashchange", onNav); removeEventListener("keydown", onKey);
      if (fromNav !== true && history.state && history.state.admOv) { try { history.back(); } catch (e) { /* */ } }
    };
    const onNav = () => close(true), onKey = (e) => { if (e.key === "Escape") close(); };
    try { history.pushState({ admOv: 1 }, "", location.href); } catch (e) { /* */ }
    addEventListener("popstate", onNav); addEventListener("hashchange", onNav); addEventListener("keydown", onKey);
    o.querySelector(".adm-ov-x").onclick = () => close();
    return { el: o, close };
  }
  function lightbox(src) {
    const L = overlay(`<img src="${esc(src)}" alt="">`, "adm-lb");
    L.el.addEventListener("click", () => L.close());
    return L;
  }
  const wireZoom = (root) => {
    root.querySelectorAll("[data-adm-photo-credit]").forEach(b => { b.onclick = e => { e.preventDefault(); e.stopPropagation(); let c; try { c = JSON.parse(b.dataset.admPhotoCredit); } catch (_) { return; } showPhotoCredit(c, b); }; });
    root.querySelectorAll(".art-fig img").forEach((im) => { im.style.cursor = "zoom-in"; im.onclick = (e) => { e.preventDefault(); lightbox(im.src); }; });
    root.querySelectorAll("[data-adm-album]").forEach(b => { b.onclick = e => {
      e.preventDefault(); e.stopPropagation(); haptic(8);
      let list = []; try { list = JSON.parse(b.dataset.admAlbum); } catch (_) {}
      if (!list.length) return;
      if (H()?.album) H().album(list, 0, "Albumi"); else lightbox(list[0]);
    }; });
  };
  const pvBox = (id) => `<details class="adm-pv" open><summary>Pamja</summary><div class="adm-pv-b" id="${id}"></div></details>`;
  function itemPrev(sp, x, extraImg) {
    const img = x.img ? imgUrl(x.img) : extraImg || "", body = x.pershkrimi || x.summary || x.ex || x.text || "";
    return `<div class="adm-nc">${img ? `<span class="adm-nc-ph"><img src="${esc(img)}" alt=""></span>` : ""}<span class="adm-nc-b"><small>${esc(sp.sub(x) || "")}</small><b>${esc(sp.title(x) || "—")}</b>${body ? `<span>${esc(short(body, 200))}</span>` : ""}</span></div>`;
  }
  const cardPrevHtml = (ic, t, st, c) => `<div class="adm-cardprev"${c ? ` style="--c:${esc(c)}"` : ""}><span class="adm-sym">${icon(ic || "book")}</span><b>${esc(t || "")}</b><small>${esc(st || "")}</small></div>`;
  // pamja e një veprimi të draftit para «Publiko»
  function opPrevHtml(o) {
    const head = `<h3 class="adm-h">${esc(o.s || o.o)}</h3>`, sp = o.n && DS[o.n] && DS[o.n].lists[o.p];
    if (o.o === "lajm") { const a = (cur().lajme || []).find((x) => x.id === o.v.id); return a && a.titulli ? artHtml(a) : head; }
    if (o.o === "ikShto" && !o.del) return `<img class="adm-pv-img" src="${esc(imgUrl(o.v.file))}" alt="">${head}${o.v._nga ? `<p class="adm-hint">Shfaqet nga ${esc(fmtWhen(o.v._nga))}</p>` : ""}`;
    if (o.o === "add" && sp) return head + itemPrev(sp, o.v, sp.yt ? `https://i.ytimg.com/vi/${o.v.id}/mqdefault.jpg` : "");
    if (o.o === "set" && sp) {
      const lbl = Object.fromEntries(sp.fields.map((f) => [f[0], f[1]]));
      return head + Object.entries(o.v).map(([k, v]) => ownImg(v) ? `<img class="adm-pv-img" src="${esc(imgUrl(v))}" alt="">` : `<p><b>${esc(lbl[k] || k)}</b><br>${esc(short(v, 400))}</p>`).join("");
    }
    if (o.o === "kartaShto" && !o.del) return head + cardPrevHtml(o.v.ic, o.v.t, o.v.s);
    if (o.o === "karta") { const b = allCards().find((c) => normR(c.r) === o.r) || {}; return head + cardPrevHtml(b.ic, o.v.t || b.t || o.r, o.v.s, o.v.c); }
    return head;
  }

  async function viewNews(id) {
    const h = H(), [lp, mp] = h.panes();
    const published = (pub.lajme || []).find(x => x.id === id && newsBody(x) && !x.hid && due(x.nga));
    const a = published || (h.authorOK() ? (cur().lajme || []).find(x => x.id === id) : null);
    const back = `<header class="page-head"><a class="back-btn" href="#/kreu" aria-label="Kthehu">${icon("back")}</a><h1>${esc(a ? a.titulli : "Lajmi")}</h1>${published ? `<button class="icon-btn" type="button" data-adm-share aria-label="Ndaj">${icon("send")}</button>` : ""}</header>`;
    if (!a) {
      lp.innerHTML = back + `<div class="empty">${icon("news")}<h3>${navigator.onLine ? "Po vjen" : "Pa internet"}</h3><p>${navigator.onLine ? "Lajmi sapo u publikua: hapet për pak sekonda." : "Lajmi hapet me internet herën e parë."}</p></div>`;
      if (navigator.onLine) sync(true).then(() => { if ((cur().lajme || []).some((x) => x.id === id)) h.route(); });
    } else {
      lp.innerHTML = back + artHtml(a, h.authorOK() ? `<a class="btn adm-art-ed" href="#/autori-admin/lajme/${encodeURIComponent(a.id)}">${icon("pen")}<span>Ndrysho</span></a>` : "");
      wireZoom(lp); wireNewsVideo(lp);
      const sh = lp.querySelector("[data-adm-share]");
      if (sh) sh.onclick = () => {
        haptic(6);
        const url = publicArticleUrl(a.id), text = a.titulli + "\n" + url, android = window.FSAndroid;
        if (android && android.shareTextTo) android.shareTextTo(text, "");
        else if (navigator.share) navigator.share({ title: a.titulli, url }).catch(() => {});
        else navigator.clipboard?.writeText(url).then(() => toast("Lidhja u kopjua"), () => {});
      };
    }
    h.enter(lp); mp.innerHTML = h.emptyMain(); h.setMode("list");
  }

  // kartat: titulli, nëntitulli, ngjyra dhe fshehja sipas lidhjes; kartat e reja futen te grupet ekzistuese
  const normR = (r) => { r = String(r || "").trim().replace(/^#?\/?/, "#/").split("?")[0].replace(/\/+$/, ""); return r === "#/kreu" ? "#/" : r || "#/"; };
  function textNode(el, skipSmall) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.data.trim() && !n.parentElement.closest("svg, i, .pb-new, .ax-emo" + (skipSmall ? ", small" : "")) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
    return w.nextNode();
  }
  function cardParts(el) {
    const t = el.querySelector("strong, b, h3, h4") || el, tn = textNode(t, true);
    const s = el.querySelector("small") || (el.querySelector("strong + span"));
    return { tn, s };
  }
  function paintCards() {
    const K = cur().karta || {};
    document.querySelectorAll("[data-adm-t], [data-adm-s], .adm-hid, .adm-tint").forEach((el) => {
      const k = normR(el.getAttribute("href")), c = K[k] || {};
      const { tn, s } = cardParts(el);
      if (el.dataset.admT != null && !c.t && tn) { tn.data = el.dataset.admT; delete el.dataset.admT; }
      if (el.dataset.admS != null && !c.s && s) { s.textContent = el.dataset.admS; delete el.dataset.admS; }
      if (!c.hid) el.classList.remove("adm-hid");
      if (!c.c) { el.classList.remove("adm-tint"); el.style.removeProperty("--adm-c"); }
    });
    const keys = Object.keys(K); if (!keys.length) return;
    document.querySelectorAll("a[href^='#']").forEach((el) => {
      if (el.closest(".adm-panel, .page-head, .nav")) return;
      const c = K[normR(el.getAttribute("href"))]; if (!c) return;
      const { tn, s } = cardParts(el);
      if (c.t && tn && tn.data.trim() !== c.t) { if (el.dataset.admT == null) el.dataset.admT = tn.data; tn.data = c.t; }
      if (c.s && s && s.textContent !== c.s) { if (el.dataset.admS == null) el.dataset.admS = s.textContent; s.textContent = c.s; }
      el.classList.toggle("adm-hid", !!c.hid);
      if (c.c) { el.classList.add("adm-tint"); el.style.setProperty("--adm-c", c.c); }
    });
  }
  function addCards() {
    const G = window.FSX && window.FSX.groups; if (!G) return;
    Object.values(G).forEach((g) => { const L = g && g[1]; if (Array.isArray(L)) for (let i = L.length - 1; i >= 0; i--) if (L[i] && L[i].adm) L.splice(i, 1); });
    (cur().kartaShto || []).forEach((c) => {
      const g = G[c.g]; if (!g || !Array.isArray(g[1]) || !c.r || !c.t) return;
      const e = [String(c.r).replace(/^#?\/?/, ""), c.ic || "book", c.t, c.s || ""]; e.adm = true;
      g[1].push(e);
    });
  }
  let mo = null, moT = 0, busy = false;
  function after() {
    if (busy) return;
    busy = true;
    try { addCards(); injectNews(); paintCards(); wakeAtNext(); } catch (e) { console.warn("[admin]", e); } finally { busy = false; }
    if (!mo && Object.keys(cur().karta || {}).length) {
      mo = new MutationObserver(() => { clearTimeout(moT); moT = setTimeout(() => { if (!busy) { busy = true; try { paintCards(); } finally { busy = false; } } }, 90); });
      mo.observe(document.body, { childList: true, subtree: true });
    }
    sync();
  }

  /* ---------- GitHub (vetëm autori, me çelësin e tij) ---------- */
  const tok = () => { try { return localStorage.getItem(TOK) || ""; } catch (e) { return ""; } };
  const hdr = (json) => Object.assign({ Authorization: "Bearer " + tok(), Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" }, json ? { "Content-Type": "application/json" } : {});
  const b64 = (str) => { const by = new TextEncoder().encode(str); let s = ""; for (let i = 0; i < by.length; i += 0x8000) s += String.fromCharCode.apply(null, by.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = (b) => new TextDecoder().decode(Uint8Array.from(atob(String(b || "").replace(/\s/g, "")), (c) => c.charCodeAt(0)));
  // gabimet e GitHub-it → një fjalë; teksti shqip del te errText
  const fail = (r) => {
    const st = r.status, rate = r.headers && r.headers.get && r.headers.get("x-ratelimit-remaining") === "0";
    const e = new Error(st === 401 ? "auth" : (st === 403 || st === 429) && rate ? "rate" : st === 403 ? "perm" : st === 404 ? "repo" : st === 409 || st === 422 ? "conflict" : "http");
    e.status = st; return e;
  };
  // pa rrjet: fetch hedh TypeError; çdo thirrje e GitHub-it kalon këtu
  async function gh(url, opt) {
    try { return await fetch(url, Object.assign({ cache: "no-store" }, opt)); }
    catch (e) { const x = new Error("net"); x.status = 0; throw x; }
  }
  async function ghGet(path, ref) {
    const url = `${API}/contents/${path}?ref=${ref || "main"}&t=${Date.now()}`;
    const r = await gh(url, { headers: hdr() });
    if (r.status === 404) return { sha: null, doc: null };
    if (!r.ok) throw fail(r);
    const j = await r.json();
    let text = j.content ? unb64(j.content) : "";
    // mbi 1 MB GitHub-i nuk e dërgon përmbajtjen në JSON: lexohet «raw»
    if (!text && j.size > 0) { const rr = await gh(url, { headers: Object.assign(hdr(), { Accept: "application/vnd.github.raw+json" }) }); if (!rr.ok) throw fail(rr); text = await rr.text(); }
    let doc = null;
    if (text.trim()) { try { doc = JSON.parse(text); } catch (e) { const x = new Error("parse"); throw x; } }   // kurrë mos e mbishkruaj një skedar që s'u lexua
    return { sha: j.sha, doc };
  }
  async function ghPut(path, b64content, msg, sha) {
    const body = { message: msg, content: b64content, branch: "main" };
    if (sha) body.sha = sha;
    const r = await gh(`${API}/contents/${path}`, { method: "PUT", headers: hdr(true), body: JSON.stringify(body) });
    if (!r.ok) throw fail(r);
    return r.json().catch(() => ({}));
  }
  // DELETE kërkon sha-në e fundit: lexohet, po ndryshoi ndërkohë (409) lexohet sërish një herë
  async function ghDel(path, msg) {
    for (let k = 0; k < 2; k++) {
      const g = await gh(`${API}/contents/${path}?ref=main&t=${Date.now()}`, { headers: hdr() });
      if (g.status === 404) return true;
      if (!g.ok) throw fail(g);
      const { sha } = await g.json();
      const r = await gh(`${API}/contents/${path}`, { method: "DELETE", headers: hdr(true), body: JSON.stringify({ message: msg, sha, branch: "main" }) });
      if (r.ok || r.status === 404) return true;
      const e = fail(r); if (e.message !== "conflict") throw e;
    }
    throw new Error("conflict");
  }
  const ERR = {
    auth: "Tokeni s'pranohet: është i pavlefshëm ose ka skaduar. Vendos një të ri te «Lidhja me GitHub».",
    perm: "Tokeni s'ka leje shkrimi. Te GitHub: «Contents: Read and write» për fjala-e-shenjte-live.",
    repo: "Depoja s'u gjet: te tokeni zgjidh «Only select repositories → fjala-e-shenjte-live».",
    rate: "GitHub-i kufizoi kërkesat për pak kohë. Provo pas disa minutash.",
    conflict: "Skedari ndryshoi ndërkohë në GitHub dhe s'u bashkua. Drafti mbetet: provo sërish.",
    parse: "Skedari në GitHub s'u lexua, ndaj s'u shkrua asgjë. Drafti mbetet.",
    net: "Pa internet · drafti mbetet dhe dërgohet vetë kur kthehet rrjeti.",
  };
  const errText = (e) => (e && ERR[e.message]) || `GitHub-i u përgjigj me gabim${e && e.status ? " (" + e.status + ")" : ""}. Drafti mbetet: provo sërish.`;

  let pubBusy = false, retryT = 0, retryN = 0;
  const state = { msg: "", err: "" };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const prog = (m) => { state.msg = m; paintStatus(); };
  function summary() {
    const n = ops.length;
    return n === 1 ? ops[0].s || "1 ndryshim" : `${n} ndryshime` + (ops[n - 1] && ops[n - 1].s ? ` · ${ops[n - 1].s}` : "");
  }
  async function publish(auto) {
    if (pubBusy) return false;
    if (!ops.length && !(ls("fsa.adm.imgs") || []).length && !(ls(K_DEL) || []).length) { if (!auto) toast("Asgjë për të publikuar"); return true; }
    if (!tok()) { state.err = "Për të publikuar vendos tokenin te «Lidhja me GitHub»."; paintStatus(); if (!auto) toast(state.err); return false; }
    pubBusy = true; ls(K_WANT, true); state.err = ""; prog("Po publikoj…");
    try {
      // 1) fotot që presin (ato që autori i hoqi para publikimit nuk ngarkohen fare)
      const want = imgsIn(cur()), dels0 = ls(K_DEL) || [];
      const pend = ls("fsa.adm.imgs") || [];
      let i = 0;
      for (const path of pend.slice()) {
        i++;
        const b = ls(K_IMG + path), skip = dels0.includes(path) && !want.has(path);
        if (b && !skip) {
          prog(`Po ngarkoj foton ${i}/${pend.length}…`);
          try { await ghPut(path, b, "Autori: foto"); }
          catch (e) { if (e.message !== "conflict") throw e; }   // ekziston tashmë: u ngarkua në provën e mëparshme
        }
        if (skip) ls(K_DEL, (ls(K_DEL) || []).filter((p) => p !== path));
        ls(K_IMG + path, null); const left = (ls("fsa.adm.imgs") || []).filter((p) => p !== path); ls("fsa.adm.imgs", left);
      }
      // 2) shtresa: versioni i fundit + drafti; po ndryshoi ndërkohë (409/422), lexohet sërish dhe provohet
      const msg = "Autori: " + short(summary(), 90);
      let out = null;
      for (let k = 0; k < 4 && !out && ops.length; k++) {
        prog("Po lexoj versionin e fundit…");
        const { sha, doc } = await ghGet(FILE);
        const sent = ops.slice(), o = replay(fix(doc), sent);
        o.v = 1; o.updated = new Date().toISOString();
        try {
          prog("Po shkruaj në GitHub…");
          await ghPut(FILE, b64(JSON.stringify(o, null, 1) + "\n"), msg, sha);
          ops = ops.filter((x) => !sent.includes(x)); ls(K_OPS, ops); out = o;
          pub = o; ls(K_PUB, o); memo = null;
          if (sent.some(x => /^ik/.test(x.o || ""))) window.dispatchEvent(new Event("fs-ikonat"));
        } catch (e) {
          if (e.message !== "conflict") throw e;
          await sleep(500 * (k + 1));
        }
      }
      if (ops.length && !out) throw new Error("conflict");
      // 3) fotot që s'i përdor më asgjë: hiqen nga GitHub (gabimet këtu s'e prishin publikimin)
      const used = imgsIn(out || cur()), dels = (ls(K_DEL) || []).filter((p) => !used.has(p));
      ls(K_DEL, dels.length ? dels : null);
      let j = 0;
      for (const p of dels) {
        prog(`Po fshij fotot e vjetra ${++j}/${dels.length}…`);
        try { await ghDel(p, "Autori: fshi foto"); ls(K_DEL, (ls(K_DEL) || []).filter((x) => x !== p)); } catch (e) { if (e.message === "auth" || e.message === "net") break; }
      }
      ls(K_WANT, null); retryN = 0;
      state.msg = "U publikua ✓ · del te të gjithë për pak sekonda"; state.err = "";
      haptic([15, 30, 15]); toast(state.msg);
      refreshApp(Object.keys(DS));
      window.dispatchEvent(new CustomEvent("fs-live", { detail: { name: "lajme_bota" } }));
      return true;
    } catch (e) {
      state.msg = ""; state.err = errText(e);
      if (e.message === "net" || e.message === "http") later();
      if (!auto) toast(state.err);
      return false;
    } finally { pubBusy = false; paintStatus(); }
  }
  // riprovimi vetë: kur kthehet rrjeti dhe çdo 45 s (deri në 8 herë); drafti nuk humbet kurrë
  function later() {
    clearTimeout(retryT);
    if (retryN++ > 8) return;
    retryT = setTimeout(() => { if (ls(K_WANT)) publish(true); }, 45e3);
  }
  addEventListener("online", () => { if (ls(K_WANT) && ops.length) publish(true); });
  // ruaj dhe publiko menjëherë (ndryshimi shihet në telefon që tani; te të tjerët për pak sekonda)
  async function saveNow(op, back) {
    pushOp(op); haptic(12);
    if (back) location.hash = back;
    if (!tok()) { toast("U ruajt në draft · për ta publikuar vendos tokenin te «Lidhja me GitHub»"); return false; }
    return publish(false);
  }

  // «Provo lidhjen»: kush është tokeni dhe a mund të shkruajë te depoja live
  async function testConn() {
    const out = { login: "", repo: "", push: null };
    const u = await gh("https://api.github.com/user", { headers: hdr() });
    if (u.ok) out.login = ((await u.json()) || {}).login || "";
    else if (u.status === 401) throw fail(u);
    const r = await gh(API + "?t=" + Date.now(), { headers: hdr() });
    if (!r.ok) throw fail(r);
    const j = await r.json();
    out.repo = j.full_name || REPO;
    out.push = j.permissions ? !!(j.permissions.push || j.permissions.admin || j.permissions.maintain) : null;
    ls(K_WHO, { login: out.login, repo: out.repo, push: out.push, at: new Date().toISOString() });
    return out;
  }

  async function history() {
    const r = await gh(`${API}/commits?path=${encodeURIComponent(FILE)}&sha=main&per_page=25&t=${Date.now()}`, { headers: hdr(), cache: "no-store" });
    if (!r.ok) throw fail(r);
    return (await r.json()).map((c) => ({ sha: c.sha, msg: (c.commit && c.commit.message) || "", at: (c.commit && c.commit.author && c.commit.author.date) || "" }));
  }

  /* =====================================================================
     PANELI  (#/autori-admin[/seksioni[/elementi]])
     ===================================================================== */
  const ROOT = "#/autori-admin";
  let rawCache = {};
  async function rawOf(n) {
    if (rawCache[n] && Date.now() - rawCache[n].at < 120e3) return rawCache[n].d;
    let d = null;
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 6000);
    try { const r = await fetch(`${LIVE}data/${n}.json?t=${Date.now()}`, { cache: "no-store", credentials: "omit", signal: ctl.signal }); if (r.ok) d = await r.json(); } catch (e) { /* pa rrjet */ } finally { clearTimeout(tm); }
    if (!d) { try { await H().load(n); d = (window.FS_DATA || {})[n] || null; } catch (e) { /* */ } }
    rawCache[n] = { d, at: Date.now() };
    return d;
  }
  // elementet e një liste: burimi + të shtuarat, me gjendjen (fshehur / ndryshuar / i ri)
  async function rowsOf(n, p) {
    const spec = DS[n].lists[p], key = spec.key, raw = await rawOf(n), doc = cur();
    const o = (doc.ds[n] && doc.ds[n][p]) || { add: [], set: {}, hide: [] }, hide = new Set(o.hide || []);
    const adds = (o.add || []).map((x) => ({ x: Object.assign({}, x, (o.set || {})[key(x)] || {}), add: true }));
    const addK = new Set(adds.map((r) => key(r.x)));
    const base = ((raw && Array.isArray(getP(raw, p)) ? getP(raw, p) : [])).filter((x) => x && !addK.has(key(x))).map((x) => ({ x: Object.assign({}, x, (o.set || {})[key(x)] || {}), orig: x, ed: !!(o.set || {})[key(x)] }));
    return adds.concat(base).map((r) => Object.assign(r, { n, p, k: key(r.x), hid: hide.has(key(r.x)) }));
  }
  const rid = (n, p, k) => encodeURIComponent(`${n}~${p}~${k}`);
  const unrid = (s) => { const [n, p, ...k] = decodeURIComponent(s).split("~"); return { n, p, k: k.join("~") }; };

  function shell(title, back, body) {
    const h = H(), [lp, mp] = h.panes();
    lp.innerHTML = `<header class="page-head"><a class="back-btn" href="${back}" aria-label="Kthehu">${icon("back")}</a><h1>${esc(title)}</h1></header>
      <div class="adm-panel">${tok() || /\/github$/.test(location.hash) || /^#\/autori-admin\/?$/.test(location.hash) ? "" : `<a class="adm-key" href="${ROOT}/github">${icon("lock")}<span><b>Mungon tokeni i GitHub-it</b><small>Prek këtu për ta vendosur; ruhet vetëm në këtë telefon.</small></span></a>`}${body}</div>
      <div class="adm-bar" id="admBar"></div>`;
    h.enter(lp); mp.innerHTML = h.emptyMain(); h.setMode("list");
    paintStatus();
    return lp;
  }
  const pubClick = () => { haptic(12); publish(false).then((ok) => { if (ok && /^#\/autori-admin\/draft/.test(location.hash)) location.hash = ROOT; else if (ok) H().route(); }); };
  function paintStatus() {
    paintHead();
    const bar = document.getElementById("admBar"); if (!bar) return;
    const n = ops.length;
    bar.classList.toggle("on", !!(n || state.err || state.msg));
    bar.innerHTML = `<span class="adm-st">${state.err ? `<b class="adm-err">${esc(state.err)}</b>` : state.msg ? `<b>${esc(state.msg)}</b>` : n ? `<b>${n === 1 ? "1 ndryshim" : n + " ndryshime"} në draft</b><small>Ruajtur në telefon · shihen vetëm këtu derisa t'i publikosh</small>` : `<b>Gjithçka e publikuar</b>`}</span>
      ${n ? `<a class="btn adm-see" href="${ROOT}/draft">Shiko</a><button class="btn primary adm-pub" type="button" ${pubBusy ? "disabled" : ""}>${icon("send")}<span>${pubBusy ? "Po publikoj…" : "Publiko"}</span></button>` : ""}`;
    const b = bar.querySelector(".adm-pub"); if (b) b.onclick = pubClick;
  }
  // kreu i faqes kryesore: gjendja, tokeni, drafti dhe «Publiko»
  function paintHead() {
    const hd = document.getElementById("admHd"); if (!hd) return;
    const n = ops.length, ok = !!tok();
    hd.innerHTML = `<div class="adm-hd-s"><i class="adm-dot${state.err ? " bad" : n ? " warn" : " ok"}"></i><span><b>${state.err ? esc(state.err) : state.msg ? esc(state.msg) : n ? (n === 1 ? "1 ndryshim" : n + " ndryshime") + " në draft" : "Gjithçka e publikuar"}</b>
        <small>${n ? "Shihen vetëm këtu derisa t'i publikosh" : "Ajo që shohin të gjithë është e njëjtë me këtë telefon"}</small></span></div>
      <div class="adm-chips"><a class="adm-chip ${ok ? "ok" : "bad"}" href="${ROOT}/github">${icon("lock")}<span>${ok ? "GitHub i lidhur" : "Pa token GitHub"}</span></a>
        <a class="adm-chip" href="${ROOT}/draft">${icon("list")}<span>Drafti${n ? ` · ${n}` : ""}</span></a></div>
      ${n ? `<button class="btn primary adm-pub2" type="button" ${pubBusy ? "disabled" : ""}>${icon("send")}<span>${pubBusy ? "Po publikoj…" : "Publiko"}</span></button>` : ""}`;
    const b = hd.querySelector(".adm-pub2"); if (b) b.onclick = pubClick;
  }

  function viewHome() {
    const G = [["Përmbajtja", ["lajme", "video", "kinema", "gazetat", "postime", "ikonat"]], ["Faqja", ["kartat", "dyqani", "programi", "permbajtja"]], ["Menaxhimi", ["fshehur", "historiku", "github"]]];
    const used = new Set(G.flatMap((g) => g[1]));
    SECS.forEach((x) => { if (!used.has(x[0])) G[2][1].push(x[0]); });
    const tile = (id) => { const i = SECS.findIndex((x) => x[0] === id); if (i < 0) return ""; const [, t, ic, c] = SECS[i];
      return `<a class="adm-tile" href="${SEC_HREF[id] || `${ROOT}/${id}`}" style="--c:${c}"><span class="adm-sym">${icon(ic)}</span><span class="adm-tx"><b>${esc(t)}</b><small>${esc(countOf(id))}</small></span></a>`; };
    const lp = shell("Admin", "#/pelqyerat", `
      <section class="adm-hd" id="admHd"></section>
      ${G.map(([t, L], gi) => `<h3 class="adm-h">${t}</h3><div class="adm-grid">${L.map(tile).join("")}${gi === 1 ? `<button class="adm-tile" type="button" id="admTap" style="--c:#c0873a"><span class="adm-sym">${icon("pen")}</span><span class="adm-tx"><b>Prek për ta redaktuar</b><small>Kudo në aplikacion</small></span></button>` : ""}</div>`).join("")}`);
    lp.querySelector("#admTap").onclick = () => { haptic(12); H().tapEdit(); location.hash = "#/"; };
    paintHead();
  }
  function countOf(id) {
    const d = cur();
    if (id === "lajme") { const n = (d.lajme || []).length; return n ? `${n} të shtuara` : "Shto lajmin e parë"; }
    if (id === "kartat") { const n = Object.keys(d.karta || {}).length + (d.kartaShto || []).length; return n ? `${n} ndryshime` : "Tituj, ngjyra, fshehje"; }
    if (id === "dyqani") { const n = Object.keys(okDoc(d.dyqani) ? d.dyqani : {}).length; return n ? `${n} ndryshime` : "Çmimet dhe shpërblimet"; }
    if (id === "fshehur") { const n = hiddenList().length; return n ? `${n} të fshehura` : "Asgjë e fshehur"; }
    if (id === "ikonat") { const k = cur().ikona || {}; const n = (k.add || []).length; return n ? `${n} të shtuara` : "Posto, rendit, fshih"; }
    if (id === "historiku") return "Rikthe një version";
    if (id === "programi") return "Shërbesat, ndryshimet, njoftimet";
    if (id === "permbajtja") return "Etërit, himne, libra";
    if (id === "github") { const w = ls(K_WHO); return !tok() ? "Vendos tokenin" : w && w.login ? "Lidhur si " + w.login : "Tokeni i ruajtur"; }
    const ns = Object.keys(DS).filter((n) => DS[n].sec === id);
    let a = 0, e = 0;
    ns.forEach((n) => Object.values((d.ds || {})[n] || {}).forEach((o) => { a += (o.add || []).length; e += Object.keys(o.set || {}).length; }));
    return a || e ? [a && `${a} të shtuara`, e && `${e} të ndryshuara`].filter(Boolean).join(" · ") : id === "kinema" || id === "video" ? "Shto, ndrysho, fshi" : ns.map((n) => DS[n].label).join(" · ");
  }

  // --- Lajme ---
  function viewNewsList() {
    const L = (cur().lajme || []).slice().sort((a, b) => (pinOn(b) - pinOn(a)) || String(b.nga || b.data || b.at || "").localeCompare(String(a.nga || a.data || a.at || "")));
    const lp = shell("Lajme dhe artikuj", ROOT, `<a class="btn primary adm-add" href="${ROOT}/lajme/e-re">${icon("plus")}<span>Shkruaj lajm të ri</span></a>
      ${L.length ? `<ul class="adm-list">${L.map((a) => `<li class="adm-li-pin"><a href="${ROOT}/lajme/${encodeURIComponent(a.id)}">${a.foto ? `<img src="${esc(imgUrl(a.foto))}" alt="">` : `<i class="adm-li-ic">${icon("news")}</i>`}
        <span><b>${esc(a.titulli)}</b><small>${esc(fmtDate(a.nga || a.data || a.at))}${a.hid ? " · e fshehur" : ""}${pinOn(a) ? ` · fiksuar edhe ${esc(pinLeft(a))}` : ""}</small></span>${a.hid ? `<em class="adm-tag off">fshehur</em>` : due(a.nga) ? "" : `<em class="adm-tag ed">Programuar për ${esc(fmtWhen(a.nga))}</em>`}${pinOn(a) ? `<em class="adm-tag pin">Fiksuar</em>` : ""}</a>
        <button class="btn sm" type="button" data-pin="${esc(a.id)}">${pinOn(a) ? "Hiqe fiksimin" : "Fikso 24 orë"}</button></li>`).join("")}</ul>`
        : `<p class="adm-empty">Ende asnjë lajm. Lajmet dalin te Kreu → Lajmet.</p>`}`);
    lp.querySelectorAll("[data-pin]").forEach((b) => (b.onclick = () => {
      const a = (cur().lajme || []).find((x) => x.id === b.dataset.pin); if (!a) return;
      const on = !pinOn(a);
      saveNow({ o: "lajm", v: { id: a.id, pin: on ? new Date(Date.now() + 864e5).toISOString() : "" }, s: (on ? "Fikso 24 orë: " : "Hiq fiksimin: ") + short(a.titulli, 50) });
      viewNewsList();
    }));
  }
  function viewNewsEdit(id) {
    const isNew = id === "e-re", a0 = isNew ? { id: uid(), data: todayIso() } : (cur().lajme || []).find((x) => x.id === id);
    if (!a0) { H().navReplace(ROOT + "/lajme"); return; }
    const a = Object.assign({}, a0);
    const lp = shell(isNew ? "Lajm i ri" : "Ndrysho lajmin", ROOT + "/lajme", `
      <form class="adm-form" id="admF">
        <label>Titulli<input name="titulli" required maxlength="200" value="${esc(a.titulli || "")}"></label>
        <label>Data<input name="data" type="date" value="${esc(String(a.data || "").slice(0, 10))}"></label>
        <label>Programo: data dhe ora<input name="nga" type="datetime-local" value="${esc(localDT(a.nga))}"><small class="adm-hint">Bosh = sapo të shtypësh «Publiko». Me datë: del vetë në atë orë.</small></label>
        <label class="adm-sw"><input type="checkbox" name="pin"${pinOn(a) ? " checked" : ""}><span>Fikso 24 orë<small class="adm-hint" id="admPinL"></small></span></label>
        <div class="adm-photo">${photoBox(a.foto)}</div>
        <div class="adm-gal-ed" id="admGal"></div>
        <label>Teksti<textarea name="teksti" rows="12" placeholder="Rresht bosh ndan paragrafët">${esc(a.teksti || "")}</textarea></label>
        ${pvBox("admPrev")}
        ${acts(isNew, `<button class="btn" type="button" data-a="hid">${icon(a.hid ? "check" : "lock")}<span>${a.hid ? "Shfaqe sërish" : "Fshihe"}</span></button>
          <a class="btn" href="#/lajmi/${encodeURIComponent(a.id)}">${icon("next")}<span>Shiko në aplikacion</span></a>`)}
      </form>`);
    const f = lp.querySelector("#admF"), prev = lp.querySelector("#admPrev");
    let pinV = pinOn(a0) ? a0.pin : "";
    const read = () => Object.assign(a, { titulli: f.titulli.value.trim(), data: f.data.value || todayIso(), teksti: f.teksti.value.replace(/\r/g, "").trim(),
      nga: f.nga.value ? new Date(f.nga.value).toISOString() : "", pin: pinV });
    a.fotot = (a.fotot || []).slice();
    const gal = lp.querySelector("#admGal");
    const drawGal = () => {
      gal.innerHTML = `<p class="adm-h">Galeria${a.fotot.length ? ` · ${a.fotot.length} foto` : ""}</p><div class="adm-gal">${a.fotot.map((u, i) => `<span><img src="${esc(imgUrl(u))}" alt=""><button type="button" data-gx="${i}" aria-label="Hiq">×</button></span>`).join("")}
        <label class="adm-gal-add">${icon("plus")}<small>Hidh foto</small><input type="file" accept="image/*" multiple hidden></label></div>`;
      gal.querySelectorAll("[data-gx]").forEach((b) => (b.onclick = () => { a.fotot.splice(+b.dataset.gx, 1); drawGal(); }));
      gal.querySelector("input").onchange = async (e) => {
        const files = [...(e.target.files || [])]; if (!files.length) return;
        toast(`Po ngjesh ${files.length} foto…`);
        for (const file of files) { try { a.fotot.push(await takePhoto(file)); } catch (err) { toast("Një foto nuk u lexua"); } }
        drawGal(); draw(); toast("Fotot gati · ngarkohen kur publikon");
      };
    };
    drawGal();
    const pinL = lp.querySelector("#admPinL");
    const draw = () => {
      read(); pinL.textContent = pinV ? `Deri më ${fmtWhen(pinV)} · edhe ${pinLeft({ pin: pinV })}` : "";
      prev.innerHTML = a.titulli ? artHtml(a) + `<h3 class="adm-h">Në listë</h3><div class="adm-prev">${newsCard(a)}</div>${pinV ? `<p class="adm-hint">Fiksuar në krye të Lajmeve edhe ${esc(pinLeft({ pin: pinV }))}</p>` : ""}` : `<p class="adm-empty">Shkruaj titullin…</p>`;
      prev.querySelectorAll("a").forEach((x) => x.addEventListener("click", (e) => e.preventDefault())); wireZoom(prev);
    };
    f.addEventListener("input", draw);
    f.pin.addEventListener("change", () => { pinV = f.pin.checked ? (pinOn(a0) ? a0.pin : new Date(Date.now() + 864e5).toISOString()) : ""; draw(); });
    draw();
    wirePhoto(lp, (u) => { a.foto = u; draw(); });
    const now = wireActs(f);
    f.addEventListener("submit", (e) => {
      e.preventDefault(); read();
      if (!a.titulli) { toast("Shkruaj titullin"); return; }
      if (now() && !newsBody(a)) { toast("Shkruaj tekstin e lajmit para botimit"); return; }
      const seenPhotos = new Set(a.foto ? [newsPhotoKey(a.foto)] : []);
      a.fotot = a.fotot.filter(u => { const k = newsPhotoKey(u); if (!k || seenPhotos.has(k)) return false; seenPhotos.add(k); return true; });
      const gone = [a0.foto, ...(a0.fotot || [])].filter((u) => u && u !== a.foto && !a.fotot.includes(u));
      const op = { o: "lajm", v: { id: a.id, titulli: a.titulli, data: a.data, teksti: a.teksti, foto: a.foto || "", fotot: a.fotot, nga: a.nga || "", pin: a.pin || "", hid: !!a.hid }, s: (isNew ? "Lajm i ri: " : "Lajm: ") + short(a.titulli, 50) + (due(a.nga) ? "" : " · del më " + fmtWhen(a.nga)) };
      if (gone.length) dropImgs(gone);
      if (now()) { saveNow(op, ROOT + "/lajme"); return; }
      pushOp(op); haptic(12); toast(due(a.nga) ? "U ruajt në draft · shtyp «Publiko»" : "U programua · pas «Publiko» del vetë më " + fmtWhen(a.nga)); location.hash = ROOT + "/lajme";
    });
    const hb = lp.querySelector("[data-a=hid]");
    if (hb) hb.onclick = () => saveNow({ o: "lajm", v: { id: a.id, hid: !a0.hid }, s: (a0.hid ? "Shfaq: " : "Fshih: ") + short(a0.titulli, 50) }, ROOT + "/lajme");
    const db = lp.querySelector("[data-a=del]");
    if (db) db.onclick = () => {
      if (!confirm(`Ta fshish lajmin «${short(a0.titulli, 60)}»? Hiqet për të gjithë, bashkë me fotot e tij.`)) return;
      dropImgs([a0.foto, ...(a0.fotot || [])]);
      saveNow({ o: "lajmDel", k: a0.id, s: "Fshi lajmin: " + short(a0.titulli, 50) }, ROOT + "/lajme");
    };
  }
  // butonat e formularëve: «Publiko» (menjëherë) · «Ruaj në draft» · veprimet e tjera · «Fshi»
  function acts(isNew, extra, noDel) {
    return `<div class="adm-acts"><button class="btn primary" type="submit" data-pub="1">${icon("send")}<span>Publiko</span></button>
      <button class="btn" type="submit" data-pub="">${icon("check")}<span>Ruaj në draft</span></button>
      ${isNew ? "" : extra || ""}${isNew || noDel ? "" : `<button class="btn adm-del" type="button" data-a="del">${icon("close")}<span>Fshi</span></button>`}</div>`;
  }
  // cili buton e dërgoi formularin (e.submitter mungon në disa WebView të vjetra)
  function wireActs(f) {
    let pubNow = true;
    f.querySelectorAll("button[type=submit]").forEach((b) => b.addEventListener("click", () => { pubNow = !!b.dataset.pub; }));
    f.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.tagName === "INPUT") pubNow = false; });   // Enter në fushë: vetëm draft
    return () => { const v = pubNow; pubNow = true; return v; };
  }
  function photoBox(u) {
    return `<div class="adm-ph">${u ? `<img src="${esc(imgUrl(u))}" alt="">` : `<span>${icon("image")}</span>`}</div>
      <div class="adm-ph-b"><label class="btn">${icon("image")}<span>${u ? "Ndrysho foton" : "Shto foto"}</span><input type="file" accept="image/*" hidden></label>
      ${u ? `<button class="btn" type="button" data-a="nofoto">${icon("close")}<span>Hiq foton</span></button>` : ""}</div>`;
  }
  function wirePhoto(root, set) {
    const box = root.querySelector(".adm-photo"); if (!box) return;
    const wire = () => {
      const inp = box.querySelector("input[type=file]"), no = box.querySelector("[data-a=nofoto]");
      inp.onchange = async () => {
        const file = inp.files && inp.files[0]; if (!file) return;
        toast("Po ngjesh foton…");
        try { const u = await takePhoto(file); box.innerHTML = photoBox(u); set(u); wire(); toast("Foto gati · ngarkohet kur publikon"); }
        catch (e) { toast("Fotoja nuk u lexua"); }
      };
      if (no) no.onclick = () => { box.innerHTML = photoBox(""); set(""); wire(); };
    };
    wire();
  }

  // --- Kinemaja, Gazetat, Postimet: lista e përbashkët ---
  async function viewDsList(sec, q) {
    const ns = Object.keys(DS).filter((n) => DS[n].sec === sec), title = SECS.find((s) => s[0] === sec)[1];
    const lp = shell(title, ROOT, `<form class="adm-q" role="search"><input type="search" placeholder="Kërko…" value="${esc(q || "")}" enterkeyhint="search"></form>
      ${(() => { const A = ns.flatMap((n) => Object.entries(DS[n].lists).filter(([, l]) => l.add).map(([pp, l]) => `<a class="btn primary" href="${ROOT}/${sec}/${n === "kinema" ? "e-re" : "e-re~" + rid(n, pp, "")}">${icon("plus")}<span>${esc(l.add)}</span></a>`));
        return A.length ? `<div class="adm-add adm-acts">${A.join("")}</div>` : ""; })()}
      <div id="admRows"><p class="adm-empty">Po ngarkohet…</p></div>`);
    const all = [];
    for (const n of ns) for (const p of Object.keys(DS[n].lists)) all.push(...(await rowsOf(n, p)));
    const box = lp.querySelector("#admRows"); if (!box || !box.isConnected) return;
    let shown = 60;
    const draw = () => {
      const qq = String(lp.querySelector(".adm-q input").value || "").toLowerCase().trim();
      const L = all.filter((r) => !qq || String(DS[r.n].lists[r.p].title(r.x) || "").toLowerCase().includes(qq));
      box.innerHTML = L.length ? `<ul class="adm-list">${L.slice(0, shown).map((r) => { const sp = DS[r.n].lists[r.p], img = r.x.img ? imgUrl(r.x.img) : "";
        return `<li><a href="${ROOT}/${sec}/${rid(r.n, r.p, r.k)}">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : sp.yt ? `<img src="https://i.ytimg.com/vi/${esc(r.x.id)}/mqdefault.jpg" alt="" loading="lazy">` : `<i class="adm-li-ic">${icon(sec === "kinema" ? "film" : "news")}</i>`}
          <span><b>${esc(sp.title(r.x) || "—")}</b><small>${esc([ns.length > 1 ? DS[r.n].label : "", sp.sub(r.x)].filter(Boolean).join(" · "))}</small></span>
          ${r.hid ? `<em class="adm-tag off">fshehur</em>` : r.add && !due(r.x._nga) ? `<em class="adm-tag ed">Programuar për ${esc(fmtWhen(r.x._nga))}</em>` : r.add ? `<em class="adm-tag new">i ri</em>` : r.ed ? `<em class="adm-tag ed">ndryshuar</em>` : ""}</a></li>`; }).join("")}</ul>
          ${L.length > shown ? `<button class="btn adm-more" type="button">Shiko më shumë (${L.length - shown})</button>` : ""}` : `<p class="adm-empty">Asgjë.</p>`;
      const m = box.querySelector(".adm-more"); if (m) m.onclick = () => { shown += 60; draw(); };
    };
    lp.querySelector(".adm-q").onsubmit = (e) => { e.preventDefault(); draw(); };
    lp.querySelector(".adm-q input").oninput = () => { shown = 60; draw(); };
    draw();
  }
  const ytId = (u) => { const m = /(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/.exec(String(u || "")); return m ? m[1] : /^[\w-]{11}$/.test(String(u || "").trim()) ? String(u).trim() : ""; };
  // titulli i vërtetë i videos nga YouTube (oEmbed), që autori të mos e shkruajë vetë
  async function ytTitle(y) {
    try { const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent("https://www.youtube.com/watch?v=" + y)}`, { credentials: "omit" }); if (r.ok) { const j = await r.json(); return { title: j.title || "", ch: j.author_name || "" }; } } catch (e) { /* pa rrjet */ }
    return null;
  }
  async function viewDsEdit(sec, idp) {
    const isNew = /^e-re/.test(idp), back = `${ROOT}/${sec}`;
    let n, p, k, row;
    if (isNew) {
      if (idp === "e-re") { n = "kinema"; p = "items"; } else ({ n, p } = unrid(idp.slice(5)));
      if (!DS[n] || !DS[n].lists[p] || !DS[n].lists[p].add) { H().navReplace(back); return; }
      row = { x: n === "kinema" ? { id: "", statusi: "i disponueshëm", dataShtimit: todayIso(), tipi: "film" } : { id: "", title: "", ch: "", dur: 0 }, add: true };
    } else {
      ({ n, p, k } = unrid(idp));
      if (!DS[n] || !DS[n].lists[p]) { H().navReplace(back); return; }
      row = (await rowsOf(n, p)).find((r) => r.k === k);
      if (!row) { H().navReplace(back); return; }
    }
    const sp = DS[n].lists[p], x = Object.assign({}, row.x), needYt = isNew;
    const cats = n === "kinema" ? [...new Set((getP((await rawOf("kinema")) || {}, "items") || []).map((i) => i.kategoria).filter(Boolean))] : [];
    const field = ([f, lbl, type, opts]) => {
      const v = x[f] == null ? "" : String(x[f]);
      if (type === "area") return `<label>${esc(lbl)}<textarea name="${f}" rows="${f === "text" ? 12 : 5}">${esc(v)}</textarea></label>`;
      if (type === "img") return `<div class="adm-photo" data-f="${f}">${photoBox(v)}</div>`;
      const dl = type === "list" ? opts : type === "cat" ? cats : null;
      return `<label>${esc(lbl)}<input name="${f}" value="${esc(v)}"${dl ? ` list="adm-dl-${f}"` : ""}>${dl ? `<datalist id="adm-dl-${f}">${dl.map((o) => `<option value="${esc(o)}">`).join("")}</datalist>` : ""}</label>`;
    };
    const what = n === "kinema" ? "Film ose seri e re" : sp.label === "Reels" ? "Reel i ri" : "Video e re";
    const hidBtn = row.add ? `<button class="btn" type="button" data-a="hid">${icon(row.hid ? "check" : "lock")}<span>${row.hid ? "Shfaqe sërish" : "Fshihe"}</span></button>`
      : row.hid ? `<button class="btn" type="button" data-a="hid">${icon("check")}<span>Shfaqe sërish</span></button>` : "";
    const lp = shell(isNew ? what : "Ndrysho", back, `
      <form class="adm-form" id="admF">
        ${needYt ? `<label>Lidhja e YouTube-it<input name="yt" required inputmode="url" placeholder="https://youtu.be/…  ose  …/shorts/…"></label><div class="adm-ytp" hidden></div>` : ""}
        ${sp.yt && !isNew ? `<div class="adm-ytp"><img src="https://i.ytimg.com/vi/${esc(x.id)}/hqdefault.jpg" alt=""></div>` : ""}
        ${row.add ? `<label>Programo: data dhe ora<input name="_nga" type="datetime-local" value="${esc(localDT(x._nga))}"><small class="adm-hint">Bosh = menjëherë. Me datë: del vetë në atë orë; ti e sheh gjithmonë.</small></label>` : ""}
        ${sp.fields.map(field).join("")}
        ${pvBox("admPv")}
        ${row.orig && row.ed ? `<details class="adm-orig"><summary>Origjinali</summary><p><b>${esc(sp.title(row.orig))}</b></p><p>${esc(short(row.orig.pershkrimi || row.orig.summary || row.orig.ex || row.orig.text || "", 400))}</p></details>` : ""}
        ${acts(isNew, `${hidBtn}${row.ed ? `<button class="btn" type="button" data-a="unset">${icon("refresh")}<span>Rikthe origjinalin</span></button>` : ""}
          ${!isNew && sp.href ? `<a class="btn" href="${sp.href(x)}">${icon("next")}<span>Shiko në aplikacion</span></a>` : ""}`, !row.add && row.hid)}
      </form>`);
    const f = lp.querySelector("#admF"), now = wireActs(f);
    const pvx = () => {
      const y = Object.assign({}, x);
      sp.fields.forEach(([fl, , type]) => { const el = f.elements[fl]; if (type !== "img" && el) y[fl] = el.value; });
      const yy = f.elements.yt ? ytId(f.elements.yt.value) : sp.yt ? x.id : "";
      lp.querySelector("#admPv").innerHTML = itemPrev(sp, y, yy ? `https://i.ytimg.com/vi/${yy}/mqdefault.jpg` : "");
    };
    f.addEventListener("input", pvx); f.addEventListener("change", pvx); pvx();
    lp.querySelectorAll(".adm-photo").forEach((b) => wirePhoto({ querySelector: () => b }, (u) => { x[b.dataset.f] = u; pvx(); }));
    // lidhja e YouTube-it: parapamja dhe titulli i vërtetë (vetëm kur fusha e titullit është bosh)
    const yIn = f.elements.yt, tf = sp.fields[0][0];
    if (yIn) yIn.addEventListener("change", async () => {
      const y = ytId(yIn.value), pv = lp.querySelector(".adm-ytp");
      pv.hidden = !y; pv.innerHTML = y ? `<img src="https://i.ytimg.com/vi/${y}/hqdefault.jpg" alt="">` : "";
      if (!y) { toast("Lidhja e YouTube-it s'u njoh"); return; }
      const t = await ytTitle(y); if (!t) return;
      if (f.elements[tf] && !f.elements[tf].value.trim()) f.elements[tf].value = t.title;
      if (f.elements.ch && !f.elements.ch.value.trim()) f.elements.ch.value = t.ch;
    });
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const pubNow = now(), v = {};
      sp.fields.forEach(([fl, , type]) => { if (type === "img") { if ((x[fl] || "") !== (row.x[fl] || "")) v[fl] = x[fl] || ""; return; } const el = f.elements[fl]; if (!el) return; const val = el.value.replace(/\r/g, "").trim(); if (val !== String(row.x[fl] == null ? "" : row.x[fl])) v[fl] = val; });
      if (row.add && f.elements._nga) { const ng = f.elements._nga.value ? new Date(f.elements._nga.value).toISOString() : ""; if (ng !== (row.x._nga || "")) v._nga = ng; }
      let op;
      if (isNew) {
        const y = ytId(f.elements.yt.value); if (!y) { toast("Lidhja e YouTube-it s'u njoh"); return; }
        if (!String(v[tf] || "").trim()) { toast("Shkruaj titullin"); return; }
        if (n === "kinema") {
          const it = Object.assign({}, row.x, v, { id: "adm-" + y.toLowerCase().replace(/[^a-z0-9]/g, "") + "-" + uid().slice(-4),
            episodet: [{ id: y, nr: 1, titulli: v.titulli, kohezgjatja: 0, dataShtimit: todayIso(), burimi: { lloji: "youtube", url: "https://www.youtube.com/watch?v=" + y }, sezoni: 1 }] });
          op = { o: "add", n, p, v: it, s: "Kinema e re: " + short(it.titulli, 50) };
        } else {
          const it = Object.assign({}, row.x, v, { id: y });
          op = { o: "add", n, p, v: it, s: `${sp.label}: ` + short(it.title, 50) };
        }
      } else {
        const img0 = row.x.img;
        if (!Object.keys(v).length) { toast("Asgjë s'ndryshoi"); return; }
        if ("img" in v && img0 && img0 !== v.img) dropImgs([img0]);
        op = { o: "set", n, p, k: row.k, v, s: `${DS[n].label}: ` + short(sp.title(Object.assign({}, row.x, v)), 50) };
      }
      rawCache = {};
      if (pubNow) { saveNow(op, back); return; }
      pushOp(op); haptic(12); toast("U ruajt në draft · shtyp «Publiko»"); location.hash = back;
    });
    const title0 = short(sp.title(row.x) || "", 50);
    const hb = lp.querySelector("[data-a=hid]");
    if (hb) hb.onclick = () => saveNow({ o: "hide", n, p, k: row.k, on: !row.hid, s: (row.hid ? "Shfaq: " : "Fshih: ") + title0 }, back);
    const ub = lp.querySelector("[data-a=unset]");
    if (ub) ub.onclick = () => saveNow({ o: "unset", n, p, k: row.k, s: "Rikthe origjinalin: " + short(sp.title(row.orig || row.x), 50) }, back);
    const db = lp.querySelector("[data-a=del]");
    if (db) db.onclick = () => {
      if (row.add) {
        if (!confirm(`Ta fshish «${title0}»? Hiqet për të gjithë.`)) return;
        if (row.x.img) dropImgs([row.x.img]);
        saveNow({ o: "rm", n, p, k: row.k, s: "Fshi: " + title0 }, back);
      } else {
        // elementet që vijnë nga burimi (sinkronizimi) nuk fshihen nga skedari: fshihen për të gjithë dhe kthehen te «Të fshehurat»
        if (!confirm(`Ta fshish «${title0}» nga aplikacioni? Fshihet për të gjithë; e kthen kur të duash te «Të fshehurat».`)) return;
        saveNow({ o: "hide", n, p, k: row.k, on: true, s: "Fshi: " + title0 }, back);
      }
    };
  }

  // --- Kartat dhe titujt ---
  function allCards() {
    const G = (window.FSX && window.FSX.groups) || {}, out = [];
    Object.entries(G).forEach(([g, [gt, L]]) => (L || []).forEach((e) => { if (e && !e.adm) out.push({ g, gt, r: "#/" + e[0], ic: e[1], t: e[2], s: e[3] || "" }); }));
    return out;
  }
  function viewCards() {
    const K = cur().karta || {}, C = allCards(), adds = cur().kartaShto || [], G = (window.FSX && window.FSX.groups) || {};
    const groups = [...new Set(C.map((c) => c.g))];
    const lp = shell("Kartat dhe titujt", ROOT, `
      <p class="adm-lead">Prek një kartë për t'i ndryshuar titullin, nëntitullin, ngjyrën, ose për ta fshehur.</p>
      <a class="btn primary adm-add" href="${ROOT}/kartat/e-re">${icon("plus")}<span>Shto kartë të re</span></a>
      ${adds.length ? `<h3 class="adm-h">Kartat e shtuara</h3><ul class="adm-list">${adds.map((c) => `<li><a href="${ROOT}/kartat/${encodeURIComponent("+" + c.id)}"><i class="adm-li-ic">${icon(c.ic || "book")}</i><span><b>${esc(c.t)}</b><small>${esc((G[c.g] || [""])[0])} · ${esc(c.r)}</small></span><em class="adm-tag new">e re</em></a></li>`).join("")}</ul>` : ""}
      ${groups.map((g) => `<h3 class="adm-h">${esc(C.find((c) => c.g === g).gt)}</h3><ul class="adm-list">${C.filter((c) => c.g === g).map((c) => { const o = K[normR(c.r)] || {};
        return `<li><a href="${ROOT}/kartat/${encodeURIComponent(c.r)}"><i class="adm-li-ic"${o.c ? ` style="--c:${esc(o.c)}"` : ""}>${icon(c.ic)}</i><span><b>${esc(o.t || c.t)}</b><small>${esc(o.s || c.s)}</small></span>
          ${o.hid ? `<em class="adm-tag off">fshehur</em>` : o.t || o.s || o.c ? `<em class="adm-tag ed">ndryshuar</em>` : ""}</a></li>`; }).join("")}</ul>`).join("")}
      <h3 class="adm-h">Kartë tjetër sipas lidhjes</h3>
      <form class="adm-q" id="admAny"><input name="r" placeholder="p.sh. #/programi" required><button class="btn" type="submit">${icon("next")}</button></form>`);
    lp.querySelector("#admAny").onsubmit = (e) => { e.preventDefault(); const r = normR(e.target.r.value); if (r !== "#/" || e.target.r.value.trim()) location.hash = `${ROOT}/kartat/${encodeURIComponent(r)}`; };
  }
  function viewCardEdit(arg) {
    const G = (window.FSX && window.FSX.groups) || {};
    if (arg === "e-re" || arg.startsWith("+")) {
      const c0 = arg === "e-re" ? { id: uid(), g: Object.keys(G)[0] || "", ic: "book", r: "", t: "", s: "" } : (cur().kartaShto || []).find((c) => "+" + c.id === arg);
      if (!c0) { H().navReplace(ROOT + "/kartat"); return; }
      const sugg = [...news().map((a) => ["#/lajmi/" + a.id, a.titulli])];
      const lp = shell(arg === "e-re" ? "Kartë e re" : "Ndrysho kartën", ROOT + "/kartat", `
        <form class="adm-form" id="admF">
          <label>Grupi<select name="g">${Object.entries(G).map(([g, [gt]]) => `<option value="${esc(g)}"${g === c0.g ? " selected" : ""}>${esc(gt)}</option>`).join("")}</select></label>
          <label>Titulli<input name="t" required value="${esc(c0.t)}"></label>
          <label>Nëntitulli<input name="s" value="${esc(c0.s)}"></label>
          <label>Lidhja (faqja që hap)<input name="r" required list="adm-dl-r" value="${esc(c0.r)}" placeholder="#/…"><datalist id="adm-dl-r">${sugg.map(([r, t]) => `<option value="${esc(r)}">${esc(t)}</option>`).join("")}</datalist></label>
          <fieldset class="adm-icons"><legend>Simboli</legend>${ICONS.map((i) => `<label><input type="radio" name="ic" value="${i}"${i === c0.ic ? " checked" : ""}><span>${icon(i)}</span></label>`).join("")}</fieldset>
          ${pvBox("admNP")}
          <div class="adm-acts"><button class="btn primary" type="submit">${icon("check")}<span>Ruaj në draft</span></button>
            ${arg === "e-re" ? "" : `<button class="btn" type="button" data-a="del">${icon("close")}<span>Hiqe kartën</span></button>`}</div>
        </form>`);
      const f = lp.querySelector("#admF");
      const npd = () => { lp.querySelector("#admNP").innerHTML = cardPrevHtml((f.querySelector("input[name=ic]:checked") || {}).value || "book", f.t.value || "Titulli", f.s.value); };
      f.addEventListener("input", npd); f.addEventListener("change", npd); npd();
      f.onsubmit = (e) => {
        e.preventDefault();
        const v = { id: c0.id, g: f.g.value, t: f.t.value.trim(), s: f.s.value.trim(), r: normR(f.r.value), ic: (f.querySelector("input[name=ic]:checked") || {}).value || "book" };
        if (!v.t || v.r === "#/") { toast("Duhen titulli dhe lidhja"); return; }
        pushOp({ o: "kartaShto", v, s: "Kartë: " + short(v.t, 50) }); toast("U ruajt në draft · shtyp «Publiko»"); location.hash = ROOT + "/kartat";
      };
      const d = lp.querySelector("[data-a=del]");
      if (d) d.onclick = () => { if (!confirm("Ta heq këtë kartë të shtuar?")) return; pushOp({ o: "kartaShto", v: { id: c0.id }, del: true, s: "Hiq kartën: " + short(c0.t, 50) }); location.hash = ROOT + "/kartat"; };
      return;
    }
    const r = normR(arg), base = allCards().find((c) => normR(c.r) === r) || { r, t: "", s: "", ic: "book" }, o = (cur().karta || {})[r] || {};
    const lp = shell("Ndrysho kartën", ROOT + "/kartat", `
      <div class="adm-cardprev" style="--c:${esc(o.c || "#A26834")}"><span class="adm-sym">${icon(base.ic || "book")}</span><b id="admPT">${esc(o.t || base.t || r)}</b><small id="admPS">${esc(o.s || base.s)}</small></div>
      <form class="adm-form" id="admF">
        <p class="adm-lead">${esc(r)}</p>
        <label>Titulli<input name="t" value="${esc(o.t || "")}" placeholder="${esc(base.t)}"></label>
        <label>Nëntitulli<input name="s" value="${esc(o.s || "")}" placeholder="${esc(base.s)}"></label>
        <fieldset class="adm-tints"><legend>Ngjyra</legend><label><input type="radio" name="c" value=""${o.c ? "" : " checked"}><span class="none">—</span></label>${TINTS.map((c) => `<label><input type="radio" name="c" value="${c}"${o.c === c ? " checked" : ""}><span style="--c:${c}"></span></label>`).join("")}</fieldset>
        <label class="adm-sw"><input type="checkbox" name="hid"${o.hid ? " checked" : ""}><span>Fshihe këtë kartë kudo</span></label>
        <div class="adm-acts"><button class="btn primary" type="submit">${icon("check")}<span>Ruaj në draft</span></button>
          ${Object.keys(o).length ? `<button class="btn" type="button" data-a="unset">${icon("refresh")}<span>Rikthe origjinalin</span></button>` : ""}
          <a class="btn" href="${esc(r)}">${icon("next")}<span>Hap faqen</span></a></div>
      </form>`);
    const f = lp.querySelector("#admF"), pv = lp.querySelector(".adm-cardprev");
    f.oninput = () => { lp.querySelector("#admPT").textContent = f.t.value || base.t || r; lp.querySelector("#admPS").textContent = f.s.value || base.s; const c = (f.querySelector("input[name=c]:checked") || {}).value; pv.style.setProperty("--c", c || "#A26834"); pv.classList.toggle("off", f.hid.checked); };
    f.oninput();
    f.onsubmit = (e) => {
      e.preventDefault();
      const v = { t: f.t.value.trim(), s: f.s.value.trim(), c: (f.querySelector("input[name=c]:checked") || {}).value || "", hid: f.hid.checked };
      pushOp({ o: "karta", r, v, s: "Kartë: " + short(v.t || base.t || r, 50) + (v.hid ? " (fshehur)" : "") }); toast("U ruajt në draft · shtyp «Publiko»"); location.hash = ROOT + "/kartat";
    };
    const u = lp.querySelector("[data-a=unset]");
    if (u) u.onclick = () => { pushOp({ o: "karta", r, v: { t: "", s: "", c: "", hid: false }, s: "Rikthe kartën: " + short(base.t || r, 50) }); location.hash = ROOT + "/kartat"; };
  }

  // --- Dyqani: çmimet e qirinjve e të ikonave dhe shpërblimet e monedhave ---
  async function viewShop() {
    const C = window.FSCoins;
    if (!C) { H().navReplace(ROOT); return; }
    await C.ensure();
    const cfg = C.cfg(), L = C.labels, n = Object.keys(okDoc(cur().dyqani) ? cur().dyqani : {}).length;
    const grp = (g, t) => `<h3 class="adm-h">${t}</h3>${Object.keys(L[g]).map((k) => `<label>${esc(L[g][k])}<input type="number" inputmode="numeric" min="0" max="1000" step="1" name="${g}.${k}" value="${cfg[g][k]}" required></label>`).join("")}`;
    const lp = shell("Dyqani dhe monedhat", ROOT, `
      <p class="adm-lead">Numra të plotë nga 0 deri 1000. Ndryshimet hyjnë te aplikacioni pasi shtyp «Publiko»; pa APK të re.</p>
      <form class="adm-form" id="admF">${grp("prices", "Çmimet (monedha · 0 = falas)")}${grp("rewards", "Shpërblimet (monedha)")}
        <h3 class="adm-h">Ulje për gjithçka</h3>
        <label>Ulje % (0–100)<input type="number" inputmode="numeric" min="0" max="100" step="1" name="discount.percent" value="${cfg.discount.percent}"></label>
        <label>Nga data<input type="date" name="discount.from" value="${esc(cfg.discount.from)}"></label><label>Deri më<input type="date" name="discount.to" value="${esc(cfg.discount.to)}"></label>
        <h3 class="adm-h">Oferta për një send (çmim i posaçëm, bosh = pa ofertë)</h3>
        ${Object.keys(L.prices).map((k) => { const s = cfg.sale[k] || {}; return `<label>${esc(L.prices[k])} · çmimi i ofertës<input type="number" inputmode="numeric" min="0" max="1000" step="1" name="sale.${k}.price" value="${s.price == null ? "" : s.price}"></label>
          <label>Nga data<input type="date" name="sale.${k}.from" value="${esc(s.from || "")}"></label><label>Deri më<input type="date" name="sale.${k}.to" value="${esc(s.to || "")}"></label>`; }).join("")}
        <div class="adm-acts"><button class="btn primary" type="submit">${icon("check")}<span>Ruaj në draft</span></button>
          ${n ? `<button class="btn" type="button" data-a="reset">${icon("refresh")}<span>Rikthe origjinalet</span></button>` : ""}</div>
      </form>`);
    const f = lp.querySelector("#admF");
    f.onsubmit = (e) => {
      e.preventDefault();
      const v = {}; let bad = "";
      f.querySelectorAll("input").forEach((i) => {
        const [g, k, fl] = i.name.split("."), raw = i.value.trim();
        if (g === "prices" || g === "rewards") {
          const x = Number(raw);
          if (raw === "" || !Number.isInteger(x) || x < 0 || x > 1000) { bad = L[g][k]; return; }
          if (x !== cfg[g][k]) v[i.name] = x;
        } else if (g === "discount" && k === "percent") {
          const x = Number(raw);
          if (raw === "" || !Number.isInteger(x) || x < 0 || x > 100) { bad = "Ulja %"; return; }
          if (x !== cfg.discount.percent) v[i.name] = x;
        } else if (g === "sale" && fl === "price") {
          const x = Number(raw), now = (cfg.sale[k] || {}).price;
          if (raw !== "" && (!Number.isInteger(x) || x < 0 || x > 1000)) { bad = "Oferta: " + L.prices[k]; return; }
          if (String(raw) !== String(now == null ? "" : now)) v[i.name] = raw === "" ? "" : x;
        } else {   // datat
          const now = g === "discount" ? cfg.discount[k] : (cfg.sale[k] || {})[fl];
          if (raw !== (now || "")) v[i.name] = raw;
        }
      });
      if (bad) { toast("Numër i pavlefshëm: " + bad); return; }
      if (!Object.keys(v).length) { toast("Asgjë s'ndryshoi"); return; }
      pushOp({ o: "dyqani", v, s: "Dyqani: " + Object.keys(v).length + " ndryshime" }); toast("U ruajt në draft · shtyp «Publiko»"); location.hash = ROOT;
    };
    const r = lp.querySelector("[data-a=reset]");
    if (r) r.onclick = () => { pushOp({ o: "dyqani", reset: true, s: "Dyqani: rikthe origjinalet" }); viewShop(); };
  }

  // --- Ikonat e ditës: posto ikona të tua, ndrysho vendin, fshih/shfaq ---
  const ikId = (im) => im.adm || im.file;
  // shtresa mbi ikonat e një muaji (thirret nga app.js): shtimet e autorit, pa të fshehurat, me renditjen e zgjedhur
  function verifiedSaintIcon(x) {
    if (!x || x.verified !== true || typeof x.saintId !== "string" || !x.saintId.trim()
      || typeof x.author !== "string" || !x.author.trim() || typeof x.license !== "string" || !x.license.trim()) return false;
    const https = (s) => { try { const u = new URL(s); return u.protocol === "https:" && !u.username && !u.password; } catch (_) { return false; } };
    return https(x.file) && https(x.source);
  }
  // Botimet që autori zgjedh vetë shfaqen vetëm te galeria e ditës.
  const authorDayIcon = (x) => x.publicByAuthor === true && ownImg(x.file);
  function synaxSaintId(day, key) {
    if (!/^\d{4}-\d\d-\d\d$/.test(day || "") || !/^(intro|li|h|name):/.test(key || "")) return "";
    const dates = cur().ikona?.sinaksar;
    const aliases = [dates?.[day], dates?.[day.slice(5)]];
    for (const a of aliases) if (a && Object.prototype.hasOwnProperty.call(a, key) && typeof a[key] === "string") return a[key];
    return "";
  }
  // Vetëm galeria: mos prek skedarët, lidhjet e Sinaksarit apo ikona të datave të tjera.
  function galleryDedup(rows, k) {
    const registry = k.galleryDuplicates || {};
    const groups = [...(Array.isArray(registry.manual) ? registry.manual : []), ...(Array.isArray(registry.exact) ? registry.exact : [])];
    if (!groups.length) return rows;
    const origins = new Map((k.add || []).map(x => [x.id, x.file]));
    const key = (x) => String(x.dita || "") + "\u0000" + ikId(x);
    const byKey = new Map(rows.map(x => [key(x), x]));
    const parent = new Map(), preferred = new Map();
    const find = (x) => {
      if (!parent.has(x)) parent.set(x,x);
      if (parent.get(x)!==x) parent.set(x,find(parent.get(x)));
      return parent.get(x);
    };
    const join = (a,b) => { parent.set(find(b),find(a)); };
    groups.forEach((g, gi) => {
      if (!g || !/^20\d\d-\d\d-\d\d$/.test(g.day || "") || !Array.isArray(g.entries)) return;
      const present = [];
      g.entries.forEach((e, i) => {
        if (!e || !e.id || !e.file) return;
        const id = g.day + "\u0000" + e.id, row = byKey.get(id);
        if (!row || (origins.get(row.adm) || row.file) !== e.file || present.includes(id)) return;
        present.push(id);
        if (!preferred.has(id)) preferred.set(id,gi*10000+i);
      });
      if (present.length > 1) present.slice(1).forEach(id => join(present[0], id));
    });
    const comps = new Map();
    parent.forEach((_,id) => { const root=find(id); if(!comps.has(root)) comps.set(root,[]); comps.get(root).push(id); });
    const remove = new Set();
    comps.forEach(ids => {
      const order=(k.order || {})[byKey.get(ids[0]).dita] || [];
      const position = id => { const n=order.indexOf(ikId(byKey.get(id)));return n < 0 ? Infinity : n; };
      ids.sort((a,b) => position(a)-position(b) || (preferred.get(a) ?? Infinity)-(preferred.get(b) ?? Infinity));
      ids.slice(1).forEach(id => remove.add(id));
    });
    return rows.filter(row => !remove.has(key(row)));
  }
  function icons(list, mm, all) {
    try {
      const k = cur().ikona || {}, hide = new Set(k.hide || []);
      const adds = (k.add || []).filter((x) => x && x.dita && (!mm || x.dita.slice(5, 7) === mm) && (all || (due(x._nga) && (verifiedSaintIcon(x) || authorDayIcon(x))))).map((x) => ({ file: imgUrl(x.file), adm: x.id, dita: x.dita, _nga: x._nga || "", shenjtori: x.shenjtori || "", title: x.shenjtori || "", source: "admin", author: x.author || "", sourcePage: x.source || "", license: x.license || "", licenseUrl: x.licenseUrl || "" }));
      const visible = list.concat(adds).filter((im) => all || !hide.has(ikId(im))).map((im) => (all ? Object.assign({}, im, { _hid: hide.has(ikId(im)) }) : im));
      return all ? visible : galleryDedup(visible, k);
    } catch (e) { console.warn("[admin]", e); return list; }
  }
  function saintIconRecord(day, id) {
    if (!/^\d{4}-\d\d-\d\d$/.test(day || "") || !id) return "";
    if (day > todayIso()) return "";   // ikona e një dite del vetëm atë ditë (ora lokale), kurrë një ditë përpara
    const k = cur().ikona || {}, hide = new Set(k.hide || []);
    const rows = (k.add || []).filter((x) => verifiedSaintIcon(x) && x.saintId === id && due(x._nga) && !hide.has(x.id));
    const exact = rows.filter((x) => x.dita === day);
    const archive = rows.filter((x) => x.dita < day && x.ditaVjetore === day.slice(5))
      .sort((a, b) => b.dita.localeCompare(a.dita));
    const cand = exact.length ? exact : archive.filter((x) => x.dita === archive[0].dita);
    if (!cand.length) return "";
    const order = k.order?.[cand[0].dita] || [];
    const rank = (x) => { const i = order.indexOf(x.id); return i < 0 ? Infinity : i; };
    cand.sort((a, b) => rank(a) - rank(b));
    const x = cand[0];
    return { file: imgUrl(x.file), author: x.author || "", sourcePage: x.source || "", license: x.license || "", licenseUrl: x.licenseUrl || "" };
  }
  const saintIcon = (day, id) => saintIconRecord(day, id)?.file || "";
  const iconOrder = (dita) => ((cur().ikona || {}).order || {})[dita] || null;
  async function viewIcons(day) {
    const dita = /^\d{4}-\d\d-\d\d$/.test(day) ? day : todayIso();
    const lp = shell("Ikonat e ditës", ROOT, `<p class="adm-lead">Ikonat që poston këtu dalin te «Ikonat e ditës». Importet automatike mbeten në pritje të verifikimit.</p>
      <label class="adm-f adm-f-day"><span>Dita</span><input type="date" id="ikD" value="${dita}"></label>
      <div id="ikL"><p class="adm-empty">Po lexohen…</p></div>
      <form class="adm-ik-add" id="ikF"><h3 class="adm-h2">Shto ikonë</h3>
        <label class="adm-f"><span>Shenjtori / festa</span><input id="ikT" type="text" placeholder="p.sh. Profeti Sofonia" autocomplete="off"></label>
        <div class="adm-f2"><label class="adm-f"><span>Del në ditën</span><input id="ikDd" type="date" value="${dita}"></label>
          <label class="adm-f"><span>Shfaqe nga (ora)</span><input id="ikN" type="datetime-local"></label></div>
        <p class="adm-hint">«Shfaqe nga» është opsional: bosh = sapo publikon. Me datë dhe orë: del vetë atëherë (ti e sheh gjithmonë).</p>
        <label class="btn adm-pick">${icon("image")}<span>Zgjidh fotot</span><input id="ikP" type="file" accept="image/*" multiple hidden></label>
        <div class="adm-ik-sel" id="ikS"></div>
        <button class="btn primary" type="submit">${icon("plus")}<span>Posto</span></button></form>`);
    lp.querySelector("#ikD").onchange = (e) => { if (e.target.value) location.hash = `${ROOT}/ikonat/${e.target.value}`; };
    const box = lp.querySelector("#ikL");
    let L = [];
    try { L = (await H().dayIcons(dita, true)) || []; } catch (e) { L = []; }
    const ord = iconOrder(dita);
    if (ord) L.sort((a, b) => { const i = ord.indexOf(ikId(a)), j = ord.indexOf(ikId(b)); return (i < 0 ? 1e4 : i) - (j < 0 ? 1e4 : j); });
    if (!box.isConnected) return;
    const srcOf = (im) => ((cur().ikona || {}).add || []).find((x) => x.id === im.adm);
    const saveOrder = () => pushOp({ o: "ikRend", dita, ids: L.map(ikId), s: `Renditja e ikonave: ${fmtDate(dita)}` });
    const paint = () => {
      box.innerHTML = L.length ? `<ul class="adm-ikg">${L.map((im, i) => { const sr = im.adm ? srcOf(im) : null, wait = sr && sr._nga && !due(sr._nga);
        return `<li class="adm-ikc${im._hid ? " hid" : ""}" data-i="${i}"><button class="adm-ik-th" type="button" data-zm="${i}" aria-label="Hap ikonën"><img src="${esc(H().iconUrl(im.file))}" alt="" loading="lazy" decoding="async"></button>
          <div class="adm-ik-m"><b>${esc(im.shenjtori || im.title || "Ikonë")}</b>
            <span class="adm-ik-tags"><em class="adm-tag ${im.adm ? "new" : ""}">${im.adm ? "E shtuar nga ti" : "Instagram"}</em>${im._hid ? `<em class="adm-tag off">e fshehur</em>` : ""}${wait ? `<em class="adm-tag ed">Programuar për ${esc(fmtWhen(sr._nga))}</em>` : ""}</span>
            ${sr ? `<label class="adm-ik-n"><span>Shfaqe nga</span><input type="datetime-local" data-nga="${i}" value="${esc(localDT(sr._nga))}"></label>` : ""}
            <span class="adm-ik-b"><span class="adm-ik-grip" data-grip="${i}" title="Zvarrit për ta lëvizur" aria-label="Zvarrit">⠿</span>
              <button class="btn sm" type="button" data-up="${i}" ${i ? "" : "disabled"} aria-label="Lart">↑</button><button class="btn sm" type="button" data-dn="${i}" ${i < L.length - 1 ? "" : "disabled"} aria-label="Poshtë">↓</button>
              <button class="btn sm" type="button" data-hd="${i}">${im._hid ? "Shfaqe" : "Fshihe"}</button>${im.adm ? `<button class="btn sm adm-del" type="button" data-rm="${i}">Fshi</button>` : ""}</span></div></li>`; }).join("")}</ul>`
        : `<p class="adm-empty">Asnjë ikonë për këtë ditë.</p>`;
      const mv = (i, d) => { const j = i + d; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; saveOrder(); haptic(8); paint(); };
      box.querySelectorAll("[data-zm]").forEach((b) => (b.onclick = () => lightbox(H().iconUrl(L[+b.dataset.zm].file))));
      box.querySelectorAll("[data-up]").forEach((b) => (b.onclick = () => mv(+b.dataset.up, -1)));
      box.querySelectorAll("[data-dn]").forEach((b) => (b.onclick = () => mv(+b.dataset.dn, 1)));
      box.querySelectorAll("[data-hd]").forEach((b) => (b.onclick = () => { const im = L[+b.dataset.hd]; im._hid = !im._hid; pushOp({ o: "ikFsheh", k: ikId(im), on: im._hid, s: `${im._hid ? "Fshih" : "Shfaq"} ikonën: ${short(im.shenjtori || im.title || "", 40)}` }); paint(); }));
      box.querySelectorAll("[data-rm]").forEach((b) => (b.onclick = () => { const im = L[+b.dataset.rm]; if (!confirm("Ta fshish këtë ikonë që shtove? Hiqet për të gjithë pas «Publiko».")) return; const src = srcOf(im); if (src && src.file) dropImgs([src.file]); pushOp({ o: "ikShto", v: { id: im.adm }, del: true, s: "Hiq ikonën: " + short(im.shenjtori || "", 40) }); L.splice(+b.dataset.rm, 1); paint(); }));
      // programimi i një ikone të shtuar: «Shfaqe nga» (bosh = menjëherë)
      box.querySelectorAll("[data-nga]").forEach((inp) => (inp.onchange = () => {
        const im = L[+inp.dataset.nga], sr = srcOf(im); if (!sr) return;
        const v = Object.assign({}, sr); if (inp.value) v._nga = new Date(inp.value).toISOString(); else delete v._nga;
        pushOp({ o: "ikShto", v, s: `Programo ikonën: ${short(im.shenjtori || "", 40)}${inp.value ? " · " + fmtWhen(v._nga) : " · menjëherë"}` }); haptic(8); paint();
      }));
      // zvarritja për rirenditje (prekje dhe maus): dorezën «⠿» e zvarrit lart a poshtë
      box.querySelectorAll("[data-grip]").forEach((g) => (g.onpointerdown = (e) => {
        const li = g.closest("li"), ul = li.parentNode; e.preventDefault(); g.setPointerCapture(e.pointerId); li.classList.add("drag");
        const move = (ev) => {
          const el = document.elementFromPoint(ev.clientX, ev.clientY), t = el && el.closest && el.closest("li.adm-ikc");
          if (!t || t === li || t.parentNode !== ul) return;
          const r = t.getBoundingClientRect();
          if (ev.clientY > r.top + r.height / 2) t.after(li); else t.before(li);
        };
        const up = () => {
          g.removeEventListener("pointermove", move); g.removeEventListener("pointerup", up); g.removeEventListener("pointercancel", up); li.classList.remove("drag");
          const order = [...ul.children].map((x) => +x.dataset.i);
          if (order.some((v, k) => v !== k)) { L = order.map((k) => L[k]); saveOrder(); haptic(8); }
          paint();
        };
        g.addEventListener("pointermove", move); g.addEventListener("pointerup", up); g.addEventListener("pointercancel", up);
      }));
    };
    paint();
    // fotot e zgjedhura: miniatura para postimit; prekja i hap të plota
    const form = lp.querySelector("#ikF"), sel = lp.querySelector("#ikS"), pick = lp.querySelector("#ikP");
    let urls = [];
    const clearSel = () => { urls.forEach((u) => URL.revokeObjectURL(u)); urls = []; sel.innerHTML = ""; };
    // një grup ikonash njëherësh (deri në 50), secila me titullin e vet ose me titullin e përbashkët
    const IK_MAX = 50;
    let picked = [];
    pick.onchange = () => {
      clearSel();
      picked = [...pick.files];
      if (picked.length > IK_MAX) { toast(`Deri në ${IK_MAX} foto njëherësh · u morën ${IK_MAX} të parat`); picked = picked.slice(0, IK_MAX); }
      urls = picked.map((f) => URL.createObjectURL(f));
      sel.innerHTML = urls.map((u, i) => `<div class="adm-ik-one"><button type="button" class="adm-ik-sm" data-big="${esc(u)}"><img src="${esc(u)}" alt=""></button><input class="adm-ik-t" data-i="${i}" type="text" placeholder="Titulli (bosh = i përbashkëti)" autocomplete="off"></div>`).join("");
      sel.querySelectorAll("[data-big]").forEach((b) => (b.onclick = () => lightbox(b.dataset.big)));
      lp.querySelector(".adm-pick span").textContent = urls.length ? `${urls.length} foto të zgjedhura · ndrysho` : "Zgjidh fotot";
    };
    form.onsubmit = async (e) => {
      e.preventDefault();
      // disa foto njëherësh, të gjitha me të njëjtin titull; publikohen menjëherë
      const fs = picked.length ? picked : [...pick.files].slice(0, IK_MAX), t = lp.querySelector("#ikT").value.trim(), day = lp.querySelector("#ikDd").value || dita, ng = lp.querySelector("#ikN").value;
      const own = [...sel.querySelectorAll(".adm-ik-t")].map((x) => x.value.trim());
      if (!fs.length) { toast("Zgjidh të paktën një foto"); return; }
      if (!t && fs.some((f, i) => !own[i])) { toast("Shkruaj titullin e përbashkët ose titullin te çdo foto"); return; }
      const btn = form.querySelector("button[type=submit]"); btn.disabled = true;
      let n = 0;
      try {
        for (const [i, f] of fs.entries()) {
          try {
            if (fs.length > 1) btn.querySelector("span").textContent = `Po ngjiten ${i + 1}/${fs.length}…`;
            const ti = own[i] || t;
            const file = await takePhoto(f, true), v = { id: "ik" + uid(), file, dita: day, shenjtori: ti, publicByAuthor: true };
            if (ng) v._nga = new Date(ng).toISOString();
            pushOp({ o: "ikShto", v, s: `Shto ikonën: ${short(ti, 40)} (${fmtDate(day)})${v._nga ? " · del më " + fmtWhen(v._nga) : ""}` });
            if (day === dita) { L.splice(n, 0, { file: imgUrl(file), adm: v.id, dita: day, shenjtori: ti }); }
            n++;
          } catch (er) { toast("Një foto nuk u lexua"); }
        }
        if (n && day === dita) saveOrder();
        if (n) { form.reset(); clearSel(); picked = []; lp.querySelector(".adm-pick span").textContent = "Zgjidh fotot"; lp.querySelector("#ikDd").value = dita; paint(); haptic(12); }
        if (n && tok()) publish(false); else if (n) toast("U ruajt në draft · për ta publikuar vendos tokenin te «Lidhja me GitHub»");
        if (n && fs.length > 1) toast(`U shtuan ${n} ikona`);
      } finally { btn.disabled = false; btn.querySelector("span").textContent = "Posto"; }
    };
  }

  // --- Të fshehurat ---
  function hiddenList() {
    const d = cur(), out = [];
    (d.lajme || []).filter((a) => a.hid).forEach((a) => out.push({ t: a.titulli, w: "Lajme", un: () => pushOp({ o: "lajm", v: { id: a.id, hid: false }, s: "Shfaq: " + short(a.titulli, 50) }) }));
    Object.entries(d.ds || {}).forEach(([n, P]) => Object.entries(P || {}).forEach(([p, o]) => (o.hide || []).forEach((k) => {
      const ad = (o.add || []).find((x) => keyOf(n, p)(x) === k), sp = DS[n] && DS[n].lists[p];
      out.push({ t: (ad && sp && sp.title(ad)) || (o.set && o.set[k] && sp && sp.title(o.set[k])) || k, w: (DS[n] && DS[n].label) || n, n, p, k, un: () => pushOp({ o: "hide", n, p, k, on: false, s: "Shfaq: " + short(k, 50) }) });
    })));
    Object.entries(d.karta || {}).filter(([, c]) => c.hid).forEach(([r, c]) => out.push({ t: c.t || (allCards().find((x) => normR(x.r) === r) || {}).t || r, w: "Kartë · " + r, un: () => pushOp({ o: "karta", r, v: { hid: false }, s: "Shfaq kartën: " + r }) }));
    return out;
  }
  async function viewHidden() {
    const L = hiddenList();
    // titujt e vërtetë të elementeve të fshehura nga burimi
    for (const h of L.filter((x) => x.n && x.t === x.k)) { const raw = await rawOf(h.n), it = raw && Array.isArray(getP(raw, h.p)) ? getP(raw, h.p).find((x) => keyOf(h.n, h.p)(x) === h.k) : null; if (it) h.t = DS[h.n].lists[h.p].title(it) || h.k; }
    const lp = shell("Të fshehurat", ROOT, `<p class="adm-lead">Asgjë nuk fshihet nga burimi: çdo gjë këtu kthehet me një prekje.</p>
      ${L.length ? `<ul class="adm-list">${L.map((h, i) => `<li><div><i class="adm-li-ic">${icon("lock")}</i><span><b>${esc(h.t)}</b><small>${esc(h.w)}</small></span><button class="btn sm" type="button" data-un="${i}">Shfaqe</button></div></li>`).join("")}</ul>` : `<p class="adm-empty">Asgjë e fshehur.</p>`}`);
    lp.querySelectorAll("[data-un]").forEach((b) => (b.onclick = () => { L[+b.dataset.un].un(); haptic(10); toast("Do të shfaqet pas publikimit"); viewHidden(); }));
  }

  // --- Drafti ---
  function viewDraft() {
    const lp = shell("Drafti", ROOT, ops.length ? `<p class="adm-lead">Këto ndryshime shihen vetëm në këtë telefon derisa t'i publikosh. «Pamja» e tregon siç do të dalë.</p>
      <ul class="adm-list">${ops.slice().reverse().map((o) => `<li><div>${o.o === "ikShto" && !o.del && o.v && o.v.file ? `<img src="${esc(imgUrl(o.v.file))}" alt="">` : `<i class="adm-li-ic">${icon("pen")}</i>`}<span><b>${esc(o.s || o.o)}</b><small>${esc(fmtWhen(o.at))}</small></span><button class="btn sm" type="button" data-pv="${esc(o.id)}">Pamja</button><button class="btn sm" type="button" data-rm="${esc(o.id)}">Hiq</button></div></li>`).join("")}</ul>
      <button class="btn adm-drop" type="button">${icon("close")}<span>Hidh gjithë draftin</span></button>` : `<p class="adm-empty">Drafti është bosh.</p>`);
    lp.querySelectorAll("[data-pv]").forEach((b) => (b.onclick = () => { const o = ops.find((x) => x.id === b.dataset.pv); if (!o) return; const ov = overlay(`<div class="adm-ov-card">${opPrevHtml(o)}</div>`); wireZoom(ov.el); ov.el.querySelectorAll(".adm-ov-card a").forEach((x) => x.addEventListener("click", (e) => e.preventDefault())); }));
    lp.querySelectorAll("[data-rm]").forEach((b) => (b.onclick = () => { const o = ops.find((x) => x.id === b.dataset.rm); ops = ops.filter((x) => x !== o); ls(K_OPS, ops); memo = null; refreshApp(o ? namesOf(o) : []); viewDraft(); }));
    const d = lp.querySelector(".adm-drop");
    if (d) d.onclick = () => { if (!confirm("Ta hedh gjithë draftin? Ndryshimet e papublikuara humbasin.")) return; const ns = [...new Set(ops.flatMap(namesOf))]; ops = []; ls(K_OPS, ops); ls(K_WANT, null); memo = null; refreshApp(ns); viewDraft(); };
  }

  // --- Historiku ---
  async function viewHistory() {
    const lp = shell("Historiku", ROOT, `<p class="adm-lead">Çdo publikim mbahet. «Rikthe» e bën sërish live versionin e zgjedhur.</p><div id="admHist"><p class="adm-empty">Po lexohet…</p></div>`);
    const box = lp.querySelector("#admHist");
    if (!tok()) { box.innerHTML = `<p class="adm-empty">Historiku lexohet me çelësin e publikimit.</p>`; return; }
    let L;
    try { L = await history(); } catch (e) { box.innerHTML = `<p class="adm-empty">${esc(errText(e))}</p><button class="btn" type="button" id="admHr">${icon("refresh")}<span>Provo sërish</span></button>`; box.querySelector("#admHr").onclick = viewHistory; return; }
    if (!box.isConnected) return;
    box.innerHTML = L.length ? `<ul class="adm-list">${L.map((c, i) => `<li><div><i class="adm-li-ic">${icon(i ? "refresh" : "check")}</i><span><b>${esc(c.msg.replace(/^(Admin|Autori):\s*/, ""))}</b><small>${esc(fmtWhen(c.at))}${i ? "" : " · versioni live"}</small></span>${i ? `<button class="btn sm" type="button" data-sha="${esc(c.sha)}">Rikthe</button>` : ""}</div></li>`).join("")}</ul>` : `<p class="adm-empty">Ende asnjë publikim.</p>`;
    box.querySelectorAll("[data-sha]").forEach((b) => (b.onclick = async () => {
      const c = L.find((x) => x.sha === b.dataset.sha);
      if (!confirm(`Të rikthehet versioni i ${fmtWhen(c.at)}?`)) return;
      b.disabled = true; toast("Po lexoj versionin…");
      try {
        const { doc } = await ghGet(FILE, c.sha);
        pushOp({ o: "restore", doc: fix(doc), s: "Rikthe versionin e " + fmtWhen(c.at) });
        await publish(false);
        viewHistory();
      } catch (e) { b.disabled = false; toast(errText(e)); }
    }));
  }

  // --- Lidhja me GitHub: tokeni i autorit (vetëm në këtë telefon), prova e lidhjes, heqja ---
  function viewGithub() {
    const has = !!tok(), w = ls(K_WHO);
    const who = (x) => x && (x.login || x.repo) ? `${x.login ? `Lidhur si <b>${esc(x.login)}</b>` : "Lidhur"} · ${esc(x.repo || REPO)}${x.push === false ? ` · <b class="adm-err">pa leje shkrimi</b>` : x.push ? " · mund të publikojë" : ""}` : "";
    const lp = shell("Lidhja me GitHub", ROOT, `
      <p class="adm-lead">Çdo publikim shkon te depoja <b>${esc(REPO)}</b> (dega main) dhe del te të gjithë për pak sekonda. Tokeni ruhet <b>vetëm në këtë telefon</b>: nuk hyn në kopjen rezervë dhe s'dërgohet askund tjetër përveç GitHub-it.</p>
      <div class="adm-gh-st${has ? " on" : ""}" id="ghSt">${has ? who(w) || "Tokeni është ruajtur. Prek «Provo lidhjen»." : "Ende pa token: publikimi s'është i mundur."}</div>
      <form class="adm-form" id="ghF" autocomplete="off">
        <label>${has ? "Ndërro tokenin" : "Tokeni (fine-grained)"}<input name="t" type="password" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="github_pat_…"></label>
        <div class="adm-acts">
          <button class="btn primary" type="submit">${icon("check")}<span>Ruaje</span></button>
          <button class="btn" type="button" id="ghTest"${has ? "" : " disabled"}>${icon("refresh")}<span>Provo lidhjen</span></button>
          <button class="btn adm-del" type="button" id="ghDel"${has ? "" : " disabled"}>${icon("close")}<span>Hiq tokenin</span></button>
        </div>
      </form>
      <details class="adm-orig adm-how"><summary>Si merret tokeni (falas)</summary><ol>
        <li>github.com → foto e profilit → <b>Settings</b> → <b>Developer settings</b> → <b>Personal access tokens</b> → <b>Fine-grained tokens</b> → <b>Generate new token</b>.</li>
        <li>Emri: p.sh. «Paneli i autorit» · Expiration: p.sh. 1 vit.</li>
        <li>Repository access: <b>Only select repositories</b> → <b>fjala-e-shenjte-live</b>.</li>
        <li>Permissions → Repository → <b>Contents: Read and write</b>. Asgjë tjetër.</li>
        <li><b>Generate token</b>, kopjoje dhe ngjite këtu. Pastaj «Provo lidhjen».</li></ol></details>`);
    const st = lp.querySelector("#ghSt"), f = lp.querySelector("#ghF");
    const test = async () => {
      st.className = "adm-gh-st on"; st.textContent = "Po provoj lidhjen…";
      try { const r = await testConn(); st.innerHTML = "✓ " + who(r); if (r.push === false) toast(ERR.perm); else toast("Lidhja punon ✓"); }
      catch (e) { st.className = "adm-gh-st bad"; st.textContent = errText(e); }
    };
    f.onsubmit = (e) => {
      e.preventDefault();
      const v = f.t.value.trim(); f.t.value = "";
      if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(v)) { toast("Ky s'duket si token GitHub (nis me github_pat_)"); return; }
      try { localStorage.setItem(TOK, v); } catch (er) { toast("Tokeni s'u ruajt: memoria e telefonit"); return; }
      ls(K_WHO, null); haptic(14); toast("Tokeni u ruajt ✓");
      viewGithub(); const t2 = document.getElementById("ghTest"); if (t2) t2.click();
      if (ops.length || (ls("fsa.adm.imgs") || []).length) setTimeout(() => publish(true), 1500);
    };
    lp.querySelector("#ghTest").onclick = test;
    lp.querySelector("#ghDel").onclick = () => {
      if (!confirm("Ta heq tokenin nga ky telefon? Pa të s'publikohet asgjë (as Programi). Drafti mbetet.")) return;
      try { localStorage.removeItem(TOK); } catch (e) { /* */ }
      ls(K_WHO, null); haptic(20); toast("Tokeni u hoq nga ky telefon"); viewGithub();
    };
  }

  /* ---------- Rrugët ---------- */
  async function view(v, parts) {
    const h = H();
    if (v === "lajmi") return viewNews(decodeURIComponent(parts[1] || ""));
    if (!h.authorOK()) { h.navReplace("#/pelqyerat"); return; }
    const sec = parts[1] || "", arg = parts[2] ? decodeURIComponent(parts.slice(2).join("/")) : "";
    if (!sec) return viewHome();
    if (sec === "lajme") return arg ? viewNewsEdit(arg) : viewNewsList();
    if (sec === "kartat") return arg ? viewCardEdit(arg) : viewCards();
    if (sec === "ikonat") return viewIcons(arg);
    if (sec === "dyqani") return viewShop();
    if (sec === "fshehur") return viewHidden();
    if (sec === "historiku") return viewHistory();
    if (sec === "draft") return viewDraft();
    if (sec === "github") return viewGithub();
    if (SECS.some((s) => s[0] === sec) && Object.values(DS).some((d) => d.sec === sec)) return arg ? viewDsEdit(sec, parts.slice(2).join("/")) : viewDsList(sec);
    h.navReplace(ROOT);
  }
  const has = (v) => v === "lajmi" || v === "autori-admin";

  // drafti i mbetur nga një publikim i ndërprerë: provohet vetë sapo ka rrjet
  setTimeout(() => { if (ls(K_WANT) && ops.length && navigator.onLine) publish(true); }, 4000);

  // lajmet tona për rrjedhën e Kreut (Lajmet): vetëm ato të dukshme, me foto të gatshme
  const feedNews = () => { try { return news().map((a) => Object.assign({}, a, { fotoOriginal: a.foto || "", foto: a.foto ? imgUrl(a.foto) : "", url: publicArticleUrl(a.id) })); } catch (e) { return []; } };
  // Kreditet e detyrueshme, të ndara nga leximi dhe pamja e ikonave.
  function credits() {
    const out = [], seen = new Set(), safe = u => /^https:\/\//i.test(u || "") ? u : "";
    const optional = (s) => /\bCC0\b|public[ -]?domain|publicdomain\/|domen(?:i)? publik|\bPDM\b/i.test(s || "");
    const add = (c) => {
      if (!c.author || optional([c.author,c.license,c.licenseUrl].join(" "))) return;
      const k = c.source || c.author;
      if (seen.has(k)) return; seen.add(k); out.push(c);
    };
    (pub.lajme || []).filter(a => a && !a.hid && due(a.nga)).forEach(a => { add({title:a.titulli,author:a.fotoKredi,source:safe(a.fotoBurimi),license:"",licenseUrl:safe(a.fotoLicenca)}); (Array.isArray(a.fotoKredite)?a.fotoKredite:[]).forEach(c=>add({title:c.title||a.titulli,author:c.author,source:safe(c.source),license:c.license||"",licenseUrl:safe(c.licenseUrl)})); });
    (pub.ikona?.add || []).filter(a => a && due(a._nga)).forEach(a => add({title:a.shenjtori || a.title || "Ikonë",author:a.author,source:safe(a.source),license:a.license || "",licenseUrl:safe(a.licenseUrl)}));
    return out;
  }
  window.FSAdmin = Object.freeze({ credits, photoCredit, photoCreditButton, showPhotoCredit, apply, after, has, view, sync, publish, icons, iconOrder, saintIcon, saintIconRecord, synaxSaintId, img: imgUrl, news: feedNews, newsVideoParts, attachNewsVideo,
    // kartat që autori i ka fshehur (p.sh. «#/lajmi/<id>»): Gazeta i lë jashtë njësoj
    hidden: (r) => !!(((String(r || "").startsWith("#/lajmi/") ? pub : cur()).karta || {})[r] || {}).hid, get pending() { return ops.length; } });
})();
