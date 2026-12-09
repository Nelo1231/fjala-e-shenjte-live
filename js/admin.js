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
   Fotot: ngjeshen në telefon (≤1600 px, JPEG .85) dhe ngarkohen te data/admin/img/ (fotot e vjetra te img/admin/ lexohen njësoj).
   ===================================================================== */
(() => {
  "use strict";
  const LIVE = "https://nelo1231.github.io/fjala-e-shenjte-live/";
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
  const empty = () => ({ v: 1, updated: "", lajme: [], ds: {}, karta: {}, kartaShto: [], ikona: { add: [], order: {}, hide: [] } });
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
  const namesOf = (op) => (op.n ? [op.n] : op.o === "restore" ? Object.keys(DS) : /^ik/.test(op.o) ? ["ikonat"] : []);

  /* ---------- Fotot: ngjeshen në telefon (≤1600 px, JPEG .85); ruhen në telefon derisa të publikohen ---------- */
  const imgNow = {};   // fotot e sapo ngarkuara shihen menjëherë, para se GitHub Pages t'i shpërndajë
  const ownImg = (u) => typeof u === "string" && (u.startsWith(LIVE + IMG_DIR) || u.startsWith(LIVE + IMG_OLD));
  const imgUrl = (u) => {
    if (!ownImg(u)) return u;
    const path = u.slice(LIVE.length);
    if (imgNow[path]) return imgNow[path];
    const b = ls(K_IMG + path);
    return b ? `data:image/${/\.webp$/.test(path) ? "webp" : "jpeg"};base64,` + b : u;
  };
  async function shrink(file, max) {
    const url = URL.createObjectURL(file), im = new Image(); im.src = url;
    try { await im.decode(); } finally { setTimeout(() => URL.revokeObjectURL(url), 0); }
    const sc = Math.min(1, (max || 1600) / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(im.naturalWidth * sc)); cv.height = Math.max(1, Math.round(im.naturalHeight * sc));
    const cx = cv.getContext("2d");
    cx.fillStyle = "#fff"; cx.fillRect(0, 0, cv.width, cv.height);   // PNG me tejdukshmëri: sfond i bardhë, jo i zi
    cx.drawImage(im, 0, 0, cv.width, cv.height);
    let q = 0.85, blob = null;
    do { blob = await new Promise((r) => cv.toBlob(r, "image/jpeg", q)); q -= 0.1; } while (blob && blob.size > 700e3 && q > 0.5);
    return blob;
  }
  const b64Blob = (blob) => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result).split(",")[1]); fr.onerror = rej; fr.readAsDataURL(blob); });
  async function takePhoto(file) {
    const blob = await shrink(file);
    if (!blob) throw new Error("foto");
    const path = `${IMG_DIR}${todayIso().slice(0, 7)}/${uid()}.jpg`, b = await b64Blob(blob);
    ls(K_IMG + path, b);
    if (!ls(K_IMG + path)) throw new Error("memoria");   // memoria e telefonit plot: fotoja s'u ruajt
    const pend = ls("fsa.adm.imgs") || []; pend.push(path); ls("fsa.adm.imgs", pend);
    imgNow[path] = URL.createObjectURL(blob);
    return LIVE + path;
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
  const unofficialNews = (x) => {
    if (x?.src_id === "koash_kisha" || x?.id === "koash_kisha") return true;
    try { return new URL(x?.link || x?.home || "").hostname === "orthodox-news.pages.dev"; } catch (_) { return false; }
  };
  const apply = (name, src) => {
    try {
      if (name === "lajme_bota" && Array.isArray(src?.items)) src = { ...src, items: src.items.filter((x) => !unofficialNews(x)),
        ...(Array.isArray(src.sources) ? { sources: src.sources.filter((x) => !unofficialNews(x)) } : {}) };
      return applyTo(cur(), name, src);
    } catch (e) { console.warn("[admin]", e); return src; }
  };

  /* ---------- Leximi i shtresës për të gjithë: pa cache kur ka rrjet; kopja e fundit për offline ---------- */
  let syncAt = 0;
  async function fetchPub() {
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 6000);
    try {
      const r = await fetch(`${LIVE}${FILE}?t=${Date.now()}`, { cache: "no-store", credentials: "omit", signal: ctl.signal });
      if (r.status === 404) return empty();
      return r.ok ? fix(await r.json()) : null;
    } catch (e) { return null; } finally { clearTimeout(tm); }
  }
  async function sync(force) {
    if (!force && Date.now() - syncAt < 120e3) return;
    syncAt = Date.now();
    const j = await fetchPub();
    // GitHub Pages vonohet rreth një minutë pas publikimit: kopja më e re fiton
    if (!j || (pub.updated && (!j.updated || j.updated < pub.updated))) return;
    setPub(j);
  }
  function setPub(j) {
    const before = pub;
    if (JSON.stringify(j) === JSON.stringify(before)) return;
    pub = j; ls(K_PUB, j); memo = null;
    const names = Object.keys(DS).filter((n) => JSON.stringify((before.ds || {})[n] || null) !== JSON.stringify((j.ds || {})[n] || null));
    refreshApp(names);
    if (names.includes("lajme_bota") || JSON.stringify(before.lajme) !== JSON.stringify(j.lajme))
      window.dispatchEvent(new CustomEvent("fs-live", { detail: { name: "lajme_bota" } }));
  }
  // pas çdo ndryshimi: të dhënat e prekura rilexohen; faqja që shihet rivizatohet vetëm po varet prej tyre
  const VIEWS = { kinema: ["kinema"], lajme_bota: ["lajme", "gazeta", "kisha"], vatikan: ["vatikani", "gazeta"], shkolla: ["shkolla", "kisha"], transmetimet: ["transmetime"], reels: [] };
  function refreshApp(names) {
    const h = H(); if (!h) return;
    try { h.reset(names || []); } catch (e) { /* */ }
    const v = location.hash.replace(/^#\/?/, "").split("/")[0];
    if (/^autori-admin/.test(v)) return;
    if ((names || []).some((n) => (VIEWS[n] || []).includes(v)) || v === "lajmi") h.route(); else after();
  }

  /* ---------- Pamja për të gjithë: lajmet tona, kartat ---------- */
  const news = () => (cur().lajme || []).filter((a) => a && a.id && a.titulli && !a.hid && due(a.nga)).sort((a, b) => String(b.nga || b.data || b.at || "").localeCompare(String(a.nga || a.data || a.at || "")));
  const paras = (t) => String(t || "").replace(/\r/g, "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
  function articleText(a) {
    let url;
    try { url = new URL(a.urlBurimi); } catch (_) {}
    if (!url || url.protocol !== "https:" || url.username || url.password) return paras(a.teksti);
    const body = String(a.teksti || "").split("\n").filter((x) => x.trim() !== a.urlBurimi).join("\n");
    return paras(body) + `<p><a class="btn" href="${esc(url.href)}" target="_blank" rel="noopener noreferrer">Shih njoftimin dhe materialet te burimi zyrtar</a></p>`;
  }
  function newsCard(a) {
    const img = a.foto ? imgUrl(a.foto) : "";
    return `<a class="adm-nc" href="#/lajmi/${encodeURIComponent(a.id)}">${img ? `<span class="adm-nc-ph"><img src="${esc(img)}" alt="" loading="lazy" decoding="async"></span>` : ""}
      <span class="adm-nc-b"><small>${esc(fmtDate(a.nga || a.data || a.at))}${(a.fotot || []).length ? ` · ${(a.fotot || []).length + (a.foto ? 1 : 0)} foto` : ""}</small><b>${esc(a.titulli)}</b>${a.teksti ? `<span>${esc(short(a.teksti, 150))}</span>` : ""}</span></a>`;
  }
  let dueT = 0;
  function wakeAtNext() {
    clearTimeout(dueT);
    const d = cur(), t = [...(d.lajme || []).map((a) => a.nga), ...Object.values(d.ds || {}).flatMap((P) => Object.values(P || {}).flatMap((o) => (o.add || []).map((x) => x._nga)))]
      .map((x) => Date.parse(x || "")).filter((x) => x > Date.now()).sort((a, b) => a - b)[0];
    if (t && t - Date.now() < 864e5) dueT = setTimeout(() => refreshApp(Object.keys(DS)), t - Date.now() + 500);
  }
  function injectNews() {
    const h = H(); if (!h) return;
    const [lp] = h.panes(), v = location.hash.replace(/^#\/?/, "").split("/")[0] || "kreu";
    lp.querySelectorAll(".adm-news").forEach((x) => x.remove());
    if (v !== "kisha" && v !== "lajme") return;
    const L = news(); if (!L.length) return;
    const sec = document.createElement("section");
    sec.className = "adm-news";
    sec.innerHTML = `<h2 class="section-title">Lajmet tona</h2><div class="adm-nl">${L.slice(0, 6).map(newsCard).join("")}</div>`;
    const t = [...lp.querySelectorAll(".section-title")].find((x) => /Lajmet e fundit/.test(x.textContent));
    if (t) t.before(sec);
    else { let at = lp.querySelector(".page-head"); while (at && at.nextElementSibling && at.nextElementSibling.matches(".lj-tabs, .seg, [role=tablist]")) at = at.nextElementSibling; if (at) at.after(sec); else lp.prepend(sec); }
  }
  async function viewNews(id) {
    const h = H(), [lp, mp] = h.panes();
    const a = (cur().lajme || []).find((x) => x.id === id && ((!x.hid && due(x.nga)) || h.authorOK()));
    const back = `<header class="page-head"><a class="back-btn" href="#/kisha" aria-label="Kthehu">${icon("back")}</a><h1>${esc(a ? a.titulli : "Lajmi")}</h1></header>`;
    if (!a) {
      lp.innerHTML = back + `<div class="empty">${icon("news")}<h3>${navigator.onLine ? "Po vjen" : "Pa internet"}</h3><p>${navigator.onLine ? "Lajmi sapo u publikua: hapet pas rreth një minute." : "Lajmi hapet me internet herën e parë."}</p></div>`;
      if (navigator.onLine) sync(true).then(() => { if ((cur().lajme || []).some((x) => x.id === id)) h.route(); });
    } else {
      const img = a.foto ? imgUrl(a.foto) : "";
      lp.innerHTML = back + `<article class="adm-art">${img ? `<figure class="adm-art-ph"><img src="${esc(img)}" alt=""></figure>` : ""}
        <p class="adm-art-d">${esc(fmtDate(a.nga || a.data || a.at))}</p><h2 class="adm-art-t">${esc(a.titulli)}</h2><div class="adm-art-x">${articleText(a)}</div>
        ${(a.fotot || []).length ? `<div class="adm-gal">${a.fotot.map((u) => `<img src="${esc(imgUrl(u))}" alt="" loading="lazy" decoding="async">`).join("")}</div>` : ""}
        ${h.authorOK() ? `<a class="btn adm-art-ed" href="#/autori-admin/lajme/${encodeURIComponent(a.id)}">${icon("pen")}<span>Ndrysho</span></a>` : ""}</article>`;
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
      state.msg = "U publikua ✓ · del te të gjithë pas rreth një minute"; state.err = "";
      haptic([15, 30, 15]); toast(state.msg);
      refreshApp(Object.keys(DS));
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
  // ruaj dhe publiko menjëherë (ndryshimi shihet në telefon që tani; te të tjerët pas ~1 minute)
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
      <div class="adm-panel">${tok() || /\/github$/.test(location.hash) ? "" : `<a class="adm-key" href="${ROOT}/github">${icon("lock")}<span><b>Mungon tokeni i GitHub-it</b><small>Prek këtu për ta vendosur; ruhet vetëm në këtë telefon.</small></span></a>`}${body}</div>
      <div class="adm-bar" id="admBar"></div>`;
    h.enter(lp); mp.innerHTML = h.emptyMain(); h.setMode("list");
    paintStatus();
    return lp;
  }
  function paintStatus() {
    const bar = document.getElementById("admBar"); if (!bar) return;
    const n = ops.length;
    bar.classList.toggle("on", !!(n || state.err || state.msg));
    bar.innerHTML = `<span class="adm-st">${state.err ? `<b class="adm-err">${esc(state.err)}</b>` : state.msg ? `<b>${esc(state.msg)}</b>` : n ? `<b>${n === 1 ? "1 ndryshim" : n + " ndryshime"} në draft</b><small>Ruajtur në telefon · shihen vetëm këtu deri sa t'i publikosh</small>` : `<b>Gjithçka e publikuar</b>`}</span>
      ${n ? `<a class="btn adm-see" href="${ROOT}/draft">Shiko</a><button class="btn primary adm-pub" type="button" ${pubBusy ? "disabled" : ""}>${icon("send")}<span>${pubBusy ? "Po publikoj…" : "Publiko"}</span></button>` : ""}`;
    const b = bar.querySelector(".adm-pub"); if (b) b.onclick = () => { haptic(12); publish(false).then((ok) => { if (ok && /^#\/autori-admin\/draft/.test(location.hash)) location.hash = ROOT; else if (ok) H().route(); }); };
  }

  function viewHome() {
    const lp = shell("Admin", "#/autori", `
      <p class="adm-lead">Prek një kartë për ta hapur. «Publiko» e bën live për të gjithë (rreth 1 minutë); «Ruaj në draft» e mban vetëm këtu.</p>
      <div class="adm-grid">${SECS.map(([id, t, ic, c], i) => `<a class="adm-card" href="${SEC_HREF[id] || `${ROOT}/${id}`}" style="--c:${c};--i:${i}">
        <span class="adm-sym">${icon(ic)}</span><b>${esc(t)}</b><small>${esc(countOf(id))}</small></a>`).join("")}
        <button class="adm-card" type="button" id="admTap" style="--c:#c0873a;--i:${SECS.length}"><span class="adm-sym">${icon("pen")}</span><b>Prek për ta redaktuar</b><small>Kudo në aplikacion</small></button>
      </div>`);
    lp.querySelector("#admTap").onclick = () => { haptic(12); H().tapEdit(); location.hash = "#/"; };
  }
  function countOf(id) {
    const d = cur();
    if (id === "lajme") { const n = (d.lajme || []).length; return n ? `${n} të shtuara` : "Shto lajmin e parë"; }
    if (id === "kartat") { const n = Object.keys(d.karta || {}).length + (d.kartaShto || []).length; return n ? `${n} ndryshime` : "Tituj, ngjyra, fshehje"; }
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
    const L = (cur().lajme || []).slice().sort((a, b) => String(b.nga || b.data || b.at || "").localeCompare(String(a.nga || a.data || a.at || "")));
    shell("Lajme dhe artikuj", ROOT, `<a class="btn primary adm-add" href="${ROOT}/lajme/e-re">${icon("plus")}<span>Shkruaj lajm të ri</span></a>
      ${L.length ? `<ul class="adm-list">${L.map((a) => `<li><a href="${ROOT}/lajme/${encodeURIComponent(a.id)}">${a.foto ? `<img src="${esc(imgUrl(a.foto))}" alt="">` : `<i class="adm-li-ic">${icon("news")}</i>`}
        <span><b>${esc(a.titulli)}</b><small>${esc(fmtDate(a.nga || a.data || a.at))}${a.hid ? " · e fshehur" : ""}${due(a.nga) ? "" : " · del më " + esc(fmtWhen(a.nga))}</small></span>${a.hid ? `<em class="adm-tag off">fshehur</em>` : due(a.nga) ? "" : `<em class="adm-tag ed">programuar</em>`}</a></li>`).join("")}</ul>`
        : `<p class="adm-empty">Ende asnjë lajm. Lajmet dalin te «Kisha», mbi «Lajmet e fundit».</p>`}`);
  }
  function viewNewsEdit(id) {
    const isNew = id === "e-re", a0 = isNew ? { id: uid(), data: todayIso() } : (cur().lajme || []).find((x) => x.id === id);
    if (!a0) { H().navReplace(ROOT + "/lajme"); return; }
    const a = Object.assign({}, a0);
    const lp = shell(isNew ? "Lajm i ri" : "Ndrysho lajmin", ROOT + "/lajme", `
      <form class="adm-form" id="admF">
        <label>Titulli<input name="titulli" required maxlength="200" value="${esc(a.titulli || "")}"></label>
        <label>Data<input name="data" type="date" value="${esc(String(a.data || "").slice(0, 10))}"></label>
        <label>Publikohet më<input name="nga" type="datetime-local" value="${esc(localDT(a.nga))}"><small class="adm-hint">Bosh = sapo të shtypësh «Publiko». Me datë: del vetë në atë orë.</small></label>
        <div class="adm-photo">${photoBox(a.foto)}</div>
        <div class="adm-gal-ed" id="admGal"></div>
        <label>Teksti<textarea name="teksti" rows="12" placeholder="Rresht bosh ndan paragrafët">${esc(a.teksti || "")}</textarea></label>
        <h3 class="adm-h">Parapamja</h3><div class="adm-prev" id="admPrev"></div>
        ${acts(isNew, `<button class="btn" type="button" data-a="hid">${icon(a.hid ? "check" : "lock")}<span>${a.hid ? "Shfaqe sërish" : "Fshihe"}</span></button>
          <a class="btn" href="#/lajmi/${encodeURIComponent(a.id)}">${icon("next")}<span>Shiko në aplikacion</span></a>`)}
      </form>`);
    const f = lp.querySelector("#admF"), prev = lp.querySelector("#admPrev");
    const read = () => Object.assign(a, { titulli: f.titulli.value.trim(), data: f.data.value || todayIso(), teksti: f.teksti.value.replace(/\r/g, "").trim(),
      nga: f.nga.value ? new Date(f.nga.value).toISOString() : "" });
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
    const draw = () => { read(); prev.innerHTML = a.titulli ? newsCard(a) : `<p class="adm-empty">Shkruaj titullin…</p>`; prev.querySelector("a")?.addEventListener("click", (e) => e.preventDefault()); };
    f.addEventListener("input", draw); draw();
    wirePhoto(lp, (u) => { a.foto = u; draw(); });
    const now = wireActs(f);
    f.addEventListener("submit", (e) => {
      e.preventDefault(); read();
      if (!a.titulli) { toast("Shkruaj titullin"); return; }
      const gone = [a0.foto, ...(a0.fotot || [])].filter((u) => u && u !== a.foto && !a.fotot.includes(u));
      const op = { o: "lajm", v: { id: a.id, titulli: a.titulli, data: a.data, teksti: a.teksti, foto: a.foto || "", fotot: a.fotot, nga: a.nga || "", hid: !!a.hid }, s: (isNew ? "Lajm i ri: " : "Lajm: ") + short(a.titulli, 50) + (due(a.nga) ? "" : " · del më " + fmtWhen(a.nga)) };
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
          ${r.hid ? `<em class="adm-tag off">fshehur</em>` : r.add && !due(r.x._nga) ? `<em class="adm-tag ed">programuar</em>` : r.add ? `<em class="adm-tag new">i ri</em>` : r.ed ? `<em class="adm-tag ed">ndryshuar</em>` : ""}</a></li>`; }).join("")}</ul>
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
        ${row.add ? `<label>Publikohet më<input name="_nga" type="datetime-local" value="${esc(localDT(x._nga))}"><small class="adm-hint">Bosh = menjëherë</small></label>` : ""}
        ${sp.fields.map(field).join("")}
        ${row.orig && row.ed ? `<details class="adm-orig"><summary>Origjinali</summary><p><b>${esc(sp.title(row.orig))}</b></p><p>${esc(short(row.orig.pershkrimi || row.orig.summary || row.orig.ex || row.orig.text || "", 400))}</p></details>` : ""}
        ${acts(isNew, `${hidBtn}${row.ed ? `<button class="btn" type="button" data-a="unset">${icon("refresh")}<span>Rikthe origjinalin</span></button>` : ""}
          ${!isNew && sp.href ? `<a class="btn" href="${sp.href(x)}">${icon("next")}<span>Shiko në aplikacion</span></a>` : ""}`, !row.add && row.hid)}
      </form>`);
    const f = lp.querySelector("#admF"), now = wireActs(f);
    lp.querySelectorAll(".adm-photo").forEach((b) => wirePhoto({ querySelector: () => b }, (u) => { x[b.dataset.f] = u; }));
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
          <div class="adm-acts"><button class="btn primary" type="submit">${icon("check")}<span>Ruaj në draft</span></button>
            ${arg === "e-re" ? "" : `<button class="btn" type="button" data-a="del">${icon("close")}<span>Hiqe kartën</span></button>`}</div>
        </form>`);
      const f = lp.querySelector("#admF");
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

  // --- Ikonat e ditës: posto ikona të tua, ndrysho vendin, fshih/shfaq ---
  const ikId = (im) => im.adm || im.file;
  // shtresa mbi ikonat e një muaji (thirret nga app.js): shtimet e autorit, pa të fshehurat, me renditjen e zgjedhur
  function icons(list, mm, all) {
    try {
      const k = cur().ikona || {}, hide = new Set(k.hide || []);
      const adds = (k.add || []).filter((x) => x && x.dita && (!mm || x.dita.slice(5, 7) === mm) && due(x._nga)).map((x) => ({ file: imgUrl(x.file), adm: x.id, dita: x.dita, shenjtori: x.shenjtori || "", title: x.shenjtori || "", source: "admin" }));
      return list.concat(adds).filter((im) => all || !hide.has(ikId(im))).map((im) => (all ? Object.assign({}, im, { _hid: hide.has(ikId(im)) }) : im));
    } catch (e) { console.warn("[admin]", e); return list; }
  }
  const iconOrder = (dita) => ((cur().ikona || {}).order || {})[dita] || null;
  async function viewIcons(day) {
    const dita = /^\d{4}-\d\d-\d\d$/.test(day) ? day : todayIso();
    const lp = shell("Ikonat e ditës", ROOT, `<p class="adm-lead">Ikonat vijnë vetë nga Instagrami i Kishës. Këtu shton të tuat, ndryshon vendin ose fsheh një ikonë; asgjë nuk fshihet nga burimi.</p>
      <label class="adm-f"><span>Dita</span><input type="date" id="ikD" value="${dita}"></label>
      <div id="ikL"><p class="adm-empty">Po lexohen…</p></div>
      <form class="adm-ik-add" id="ikF"><h3>Shto një ikonë</h3>
        <label class="adm-f"><span>Shenjtori / festa</span><input id="ikT" type="text" placeholder="p.sh. Profeti Sofonia" required></label>
        <label class="adm-f"><span>Fotot</span><input id="ikP" type="file" accept="image/*" multiple required></label>
        <button class="btn primary" type="submit">${icon("plus")}<span>Posto te kjo ditë</span></button></form>`);
    lp.querySelector("#ikD").onchange = (e) => { location.hash = `${ROOT}/ikonat/${e.target.value}`; };
    const box = lp.querySelector("#ikL");
    let L = [];
    try { L = (await H().dayIcons(dita, true)) || []; } catch (e) { L = []; }
    const ord = iconOrder(dita);
    if (ord) L.sort((a, b) => { const i = ord.indexOf(ikId(a)), j = ord.indexOf(ikId(b)); return (i < 0 ? 1e4 : i) - (j < 0 ? 1e4 : j); });
    if (!box.isConnected) return;
    const paint = () => {
      box.innerHTML = L.length ? `<ul class="adm-ik">${L.map((im, i) => `<li class="${im._hid ? "hid" : ""}"><i class="adm-ik-im" style="background-image:url('${esc(H().iconUrl(im.file))}')"></i>
          <span><b>${esc(im.shenjtori || im.title || "Ikonë")}</b><small>${im.adm ? "E shtuar nga ti" : "Instagram"}${im._hid ? " · e fshehur" : ""}</small></span>
          <span class="adm-ik-b"><button class="btn sm" type="button" data-up="${i}" ${i ? "" : "disabled"} aria-label="Lart">↑</button><button class="btn sm" type="button" data-dn="${i}" ${i < L.length - 1 ? "" : "disabled"} aria-label="Poshtë">↓</button>
          <button class="btn sm" type="button" data-hd="${i}">${im._hid ? "Shfaqe" : "Fshihe"}</button>${im.adm ? `<button class="btn sm" type="button" data-rm="${i}">Fshi</button>` : ""}</span></li>`).join("")}</ul>`
        : `<p class="adm-empty">Asnjë ikonë për këtë ditë.</p>`;
      const mv = (i, d) => { const j = i + d; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; pushOp({ o: "ikRend", dita, ids: L.map(ikId), s: `Renditja e ikonave: ${fmtDate(dita)}` }); haptic(8); paint(); };
      box.querySelectorAll("[data-up]").forEach((b) => (b.onclick = () => mv(+b.dataset.up, -1)));
      box.querySelectorAll("[data-dn]").forEach((b) => (b.onclick = () => mv(+b.dataset.dn, 1)));
      box.querySelectorAll("[data-hd]").forEach((b) => (b.onclick = () => { const im = L[+b.dataset.hd]; im._hid = !im._hid; pushOp({ o: "ikFsheh", k: ikId(im), on: im._hid, s: `${im._hid ? "Fshih" : "Shfaq"} ikonën: ${short(im.shenjtori || im.title || "", 40)}` }); paint(); }));
      box.querySelectorAll("[data-rm]").forEach((b) => (b.onclick = () => { const im = L[+b.dataset.rm]; if (!confirm("Ta fshish këtë ikonë që shtove? Hiqet për të gjithë pas «Publiko».")) return; const src = ((cur().ikona || {}).add || []).find((x) => x.id === im.adm); if (src && src.file) dropImgs([src.file]); pushOp({ o: "ikShto", v: { id: im.adm }, del: true, s: "Hiq ikonën: " + short(im.shenjtori || "", 40) }); L.splice(+b.dataset.rm, 1); paint(); }));
    };
    paint();
    lp.querySelector("#ikF").onsubmit = async (e) => {
      e.preventDefault();
      // disa foto njëherësh, të gjitha me të njëjtin titull; publikohen menjëherë
      const fs = [...lp.querySelector("#ikP").files], t = lp.querySelector("#ikT").value.trim(); if (!fs.length || !t) return;
      const btn = e.target.querySelector("button"); btn.disabled = true;
      let n = 0;
      try {
        for (const f of fs) {
          try {
            const file = await takePhoto(f), v = { id: "ik" + uid(), file, dita, shenjtori: t };
            pushOp({ o: "ikShto", v, s: `Shto ikonën: ${short(t, 40)} (${fmtDate(dita)})` });
            L.splice(n, 0, { file: imgUrl(file), adm: v.id, dita, shenjtori: t }); n++;
          } catch (er) { toast("Një foto nuk u lexua"); }
        }
        if (n) { pushOp({ o: "ikRend", dita, ids: L.map(ikId), s: `Renditja e ikonave: ${fmtDate(dita)}` }); e.target.reset(); paint(); haptic(12); }
        if (n && tok()) publish(false); else if (n) toast("U ruajt në draft · për ta publikuar vendos tokenin te «Lidhja me GitHub»");
      } finally { btn.disabled = false; }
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
    const lp = shell("Drafti", ROOT, ops.length ? `<p class="adm-lead">Këto ndryshime shihen vetëm në këtë telefon deri sa t'i publikosh.</p>
      <ul class="adm-list">${ops.slice().reverse().map((o) => `<li><div><i class="adm-li-ic">${icon("pen")}</i><span><b>${esc(o.s || o.o)}</b><small>${esc(fmtWhen(o.at))}</small></span><button class="btn sm" type="button" data-rm="${esc(o.id)}">Hiq</button></div></li>`).join("")}</ul>
      <button class="btn adm-drop" type="button">${icon("close")}<span>Hidh gjithë draftin</span></button>` : `<p class="adm-empty">Drafti është bosh.</p>`);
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
      <p class="adm-lead">Çdo publikim shkon te depoja <b>${esc(REPO)}</b> (dega main) dhe del te të gjithë pas rreth një minute. Tokeni ruhet <b>vetëm në këtë telefon</b>: nuk hyn në kopjen rezervë dhe s'dërgohet askund tjetër përveç GitHub-it.</p>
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
    if (!h.authorOK()) { h.navReplace("#/shpirti"); return; }
    const sec = parts[1] || "", arg = parts[2] ? decodeURIComponent(parts.slice(2).join("/")) : "";
    if (!sec) return viewHome();
    if (sec === "lajme") return arg ? viewNewsEdit(arg) : viewNewsList();
    if (sec === "kartat") return arg ? viewCardEdit(arg) : viewCards();
    if (sec === "ikonat") return viewIcons(arg);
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
  const feedNews = () => { try { return news().map((a) => Object.assign({}, a, { foto: a.foto ? imgUrl(a.foto) : "", url: LIVE + "#/lajmi/" + encodeURIComponent(a.id) })); } catch (e) { return []; } };
  window.FSAdmin = Object.freeze({ apply, after, has, view, sync, publish, icons, iconOrder, img: imgUrl, news: feedNews, get pending() { return ops.length; } });
})();
