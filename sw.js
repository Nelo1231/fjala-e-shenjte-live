/* Punon pa internet: ruan aplikacionin dhe tekstet në telefon. */
const VERSION = "fs-v407-xham3d-tani";
const SHELL = [
  "js/sherbesa-lexo.js", "css/sherbesa-lexo.css", "js/christmas-welcome.js", "css/christmas-welcome.css", "img/krishtlindje-urimi-2026.jpg",
  "./", "index.html", "img/emblema.webp", "img/emblema-160.webp", "img/sherbesa-sanguin-krye.webp", "img/sherbesa-zbukurime-djathtas-0c941aea0cde.webp", "img/sherbesa-zbukurime-fund-1a16efde52d3.webp", "img/sherbesa-zbukurime-krye-61782881027a.webp", "img/sherbesa-zbukurime-majtas-7ac1712dd862.webp", "css/sherbesa-ditore.css", "img/sd-djathtas-bottom-c0dbcba32f.webp", "img/sd-djathtas-tile-65902d9c3d.webp", "img/sd-djathtas-top-7ac5cea309.webp", "img/sd-majtas-bottom-0ab1c83c83.webp", "img/sd-majtas-tile-109375e674.webp", "img/sd-majtas-top-e91c03559b.webp",  "css/app.css", "css/fontet.css", "css/glass.css", "css/rafinim.css", "css/fluid.css", "css/atlas.css", "css/kreu.css", "css/profili.css", "css/gazeta.css", "css/atlasx.css", "js/fluid.js", "js/ambient.js", "js/learn.js", "js/lojerat.js", "css/lojerat.css", "js/organic.js", "js/generator.js", "js/contours.js", "js/fluid-host.js", "js/fjala-motion.js", "js/layers.js", "js/rrjedha.js", "css/rrjedha.css", "css/rr-fix.css", "js/admin.js", "css/admin.css", "css/kopertina.css", "css/lite.css", "js/profili.js", "js/llogaria.js", "js/a4.js", "css/a4.css", "js/docx-html.js", "js/vecori.js", "css/vecori.css", "js/app.js", "js/coins.js", "css/coins.css", "js/argetim.js", "css/argetim.css", "js/qiri.js", "css/qiri.css", "css/harmoni.css", "css/web.css", "js/lexime.js", "js/word.js", "js/share.js", "js/music.js", "js/himnet-bizantine.js", "data/himnet_gregoriane.js", "css/himnet-bizantine.css",
  "data/psaltiri.js", "data/kuizi.js", "data/eterit.js", "data/ungjilli.js", "data/apostulli.js", "data/profecite.js", "data/flipbooks.js", "data/tipikoja.js", "data/sherbesa-ditore.js", "data/sherbesa.js", "data/imazhet.js", "data/jerontikoni.js", "data/himnet.js", "data/pasdarka.js", "data/perleshoret.js", "data/zbritesoret.js", "data/liturgjia.js", "js/cross.js", "js/radio.js", "manifest.webmanifest",
  "icons/icon-192.png", "icons/apple-touch-icon.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== "fs-live-v1" && k !== "fs-libra-v1" && k !== "fs-studimi-v1" && k !== "fs-notify").map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// cache-i nuk rritet pa fund (adresa me ?t=… ose ?x=… bëhen hyrje të reja): mbahen më së shumti MAXC, më të vjetrat dalin, guaska mbetet
const MAXC = 450;
let trimN = 0, trimBusy = false;
function trimSoon() {
  if (++trimN % 20 || trimBusy) return;
  trimBusy = true;
  caches.open(VERSION).then(async (c) => {
    const ks = await c.keys();
    if (ks.length <= MAXC) return;
    const keep = new Set(SHELL.map((x) => new URL(x, self.registration.scope).href));
    let extra = ks.length - MAXC;
    for (const k of ks) { if (extra <= 0) break; if (keep.has(k.url)) continue; await c.delete(k); extra--; }
  }).catch(() => {}).finally(() => { trimBusy = false; });
}

// pa internet: së pari i njëjti version i skedarit, pastaj kopja më e re e tij (kurrë e para e ruajtur, që mund të jetë e vjetër)
async function offline(req) {
  const c = await caches.open(VERSION), same = await c.match(req);
  if (same) return same;
  const all = await c.matchAll(req, { ignoreSearch: true });
  return all[all.length - 1] || (await caches.match(req, { ignoreSearch: true })) || (req.mode === "navigate" ? caches.match("index.html") : undefined);
}

async function studimi(e) {
  const c = await caches.open("fs-studimi-v1"), k = e.request.url.split(/[?#]/)[0];
  const net = fetch(e.request, { cache: "no-cache" }).then((r) => { if (r.status === 200) { const p = c.put(k, r.clone()); try { e.waitUntil(p); } catch (_) { /* */ } } return r; });
  if (/\.woff2$|\/data\/[^/]+\.js$/.test(k)) { const m = await c.match(k); if (m) { net.catch(() => {}); return m; } }
  return net.catch(async () => (await c.match(k)) || Response.error());
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET") return;
  if (url.pathname.startsWith("/api/profili")) return;   // llogaria: kurrë në cache
  // Përditësimet e APK-së: kurrë nga cache-i, gjithmonë direkt nga interneti
  if (/netlify\.app$/.test(url.hostname) || /update\.json$/.test(url.pathname) || (/github\.io$/.test(url.hostname) && /\.json$/.test(url.pathname))) {
    e.respondWith(fetch(e.request, { cache: "no-store" }));
    return;
  }
  // Ikonat e ditës (ig_*, apostujt, listat mujore): kurrë në cache, gjithmonë direkt nga interneti
  if (/\/img\/ikonat-preview\/|\/img\/apostujt\/|\/images\/shenjtoret\/|\/ig_[^/]*$|\/data\/imazhet_\d\d\.json|\/data\/shenjtoret_dites\.json/.test(url.pathname)) {
    e.respondWith(fetch(e.request, { cache: "no-store" }));
    return;
  }
  // librat e Kishës (pdf/…) dhe Veprat e Etërve (libra/…), shërbesat e autorit (sherbesat/…): shfletuesi i merr vetë, me pjesë (Range); aplikacioni i ruan vetë (fs-libra-v1)
  if (/\/(pdf|libra|sherbesat)\/.+\.(pdf|docx)$/i.test(url.pathname)) return;
  // Studimi i Shkrimit: kujtesë më vete, mbushet vetëm pasi faqja hapet një herë; të dhënat dhe fontet nga kujtesa (rifreskohen në sfond), kodi nga rrjeti
  if (/\/studimi-i-shkrimit\//.test(url.pathname) && url.origin === location.origin) { e.respondWith(studimi(e)); return; }
  // YouTube luhet gjithmonë drejtpërdrejt nga rrjeti
  if (/youtube|ytimg|googlevideo/.test(url.hostname)) return;
  // fotot e lajmeve: aplikacioni nuk i ruan; shfletuesi përdor kujtesën e vet të përkohshme (e njëjta foto s'shkarkohet dy herë)
  if (e.request.destination === "image" && /(^|\.)(ugo\.al|orthodoxalbania\.org|orthodoxtimes\.com|vaticannews\.va)$/.test(url.hostname)) return;
  if (/(^|\.)(ugo\.al|orthodoxalbania\.org|orthodoxtimes\.com|vaticannews\.va)$/.test(url.hostname) || /lajme_bota\.json|shkolla\.json|mitropolite\.json|lajmet_tani\.json|vatikan\.json|transmetimet\.json|kinema\.json/.test(url.pathname)) {
    e.respondWith(fetch(e.request, { cache: "no-store" }).catch(() => new Response("", { status: 504 })));
    return;
  }
  const isFont = /fonts\.(googleapis|gstatic)\.com/.test(url.hostname);
  if (url.origin !== location.origin && !isFont) return;
  // Rrjeti së pari (që përditësimet të arrijnë), pastaj cache-i kur s'ka internet
  e.respondWith(
    fetch(e.request, (e.request.mode === "navigate" || /\/data\/[^/]+\.js$/.test(url.pathname)) ? { cache: "no-cache" } : undefined)
      .then((res) => {
        if (res.ok || res.type === "opaque") {
          const copy = res.clone();
          if (res.status === 200 || res.type === "opaque") caches.open(VERSION).then((c) => c.put(e.request, copy)).then(trimSoon).catch(() => {});
        }
        return res;
      })
      .catch(() => offline(e.request))
  );
});

/* ---------- Njoftimet për versionin web (pa Android): Gazeta 20:00, Gazetat e javës të dielën 20:00, lajme të reja ---------- */
const NKEY = "fs-notify-state";
async function nState(set) {
  const c = await caches.open("fs-notify");
  if (set) return c.put(NKEY, new Response(JSON.stringify(set)));
  const r = await c.match(NKEY);
  return r ? r.json() : {};
}
const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
// secili lloj njoftimi ndizet / fiket te Cilësimet e aplikacionit (st.prefs)
const getJson = async (u) => { try { const r = await fetch(u + "?t=" + Date.now(), { cache: "no-store" }); return r.ok ? await r.json() : null; } catch (e) { return null; } };
// një kontroll në një kohë: ping-u çdo 5 min, kthimi në aplikacion dhe periodicsync mund të vijnë njëkohësisht
// dhe pa këtë do lexonin të njëjtën gjendje e do jepnin të njëjtin njoftim dy herë
let nBusy = null;
function notifyCheck() {
  if (!nBusy) nBusy = notifyRun().catch(() => {}).finally(() => { nBusy = null; });
  return nBusy;
}
// mban mend çfarë është parë (jo vetëm të fundit), që një lajm/video i vjetër që rikthehet në krye të mos njoftohet sërish
const remember = (arr, add, max) => [...new Set([...(arr || []), ...add])].slice(-max);
// Vetëm artikujt e botuar të redaksisë, të dukshëm realisht te Kreu.
  // Kreu: vetëm lajme redaksionale të botuara, të plota dhe me foto reale.
function dailyMediaReading(n) {
  const norm=s=>String(s||"").normalize("NFD").replace(/\p{M}+/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();
  const t=norm(n?.title||n?.titulli), cat=norm(n?.cat||n?.category), link=norm(n?.link||n?.urlBurimiOrigjinal||n?.urlBurimi);
  const daily=/^(?:(?:leximet|lexim)(?: biblik[e]?)? (?:e |i )?(?:te )?dites|shenjtori i dites|shenjtoret e dites|sinaksari i dites|apostulli i dites|ungjilli i dites|ungjilli sipas|letra e apostullit|veprat e apostujve)(?: |$)/;
  return /^(?:sinaksari|apostulli|ungjilli)$/.test(t)||daily.test(t)||daily.test(cat)||/(?:^| )(?:leximet biblike te dites|leximet e dites|shenjtori i dites|sinaksari i dites)(?: |$)/.test(link);
}
  function completeEditorialNews(items, now=Date.now(), hidden=()=>false) {
    const norm=v=>String(v||"").normalize("NFKC").replace(/[\s*#_]+/g," ").trim().toLowerCase();
    const day=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
    const dateOf=a=>a.nga||(a.at&&String(a.at).slice(0,10)===a.data?a.at:a.data?a.data+"T12:00:00":a.at||"");
    const coverOk=(raw)=>{
      const s=String(raw||"").trim();
      if(!s||/[/_-](?:placeholder|no[-_]?(?:image|photo)|blank|default[-_]?cover|logo)(?:[._/-]|$)/i.test(s))return false;
      try {
        const u=new URL(s,"https://fjala.pages.dev/");
        if(u.protocol!=="https:"||u.username||u.password||u.port||!(/\.(?:jpe?g|png|webp|avif|gif)$/i.test(u.pathname)))return false;
        return /^https:\/\//i.test(s)||/^(?:\.?\/)?(?:img\/|data\/admin\/img\/)/i.test(s);
      }catch(_){return false;}
    };
    const bodyText=a=>String(a.teksti||"").split(/\n+/).filter(l=>!/^\s*(?:Burimi|Shënim|Redaksia e Fjalës së Shenjtë)\s*:/i.test(l)&&norm(l)!==norm(a.titulli)).join(" ").replace(/https?:\/\/\S+/gi," ").replace(/[\s*#_]+/g," ").trim();
    const urlKey=raw=>{try{const u=new URL(raw);if(!/^https?:$/.test(u.protocol)||u.username||u.password)return "";for(const k of [...u.searchParams.keys()])if(/^(?:utm_.*|fbclid|gclid|igshid)$/i.test(k))u.searchParams.delete(k);u.searchParams.sort();return "url:"+u.hostname.replace(/^www\./,"")+u.pathname.replace(/\/+$/,"")+u.search+(u.hash.startsWith("#/")?u.hash:"");}catch(_){return "";}};
    const seen=new Set();
    return (items||[]).filter(a=>{
      if(!a?.id||!a.titulli||dailyMediaReading(a)||a.hid||a.draft===true||a.status==="draft"||a.state==="draft"||hidden(a)||!coverOk(a.fotoOriginal||a.foto))return false;
      if(/^\d{4}-\d\d-\d\d$/.test(a.data||"")&&a.data>day(new Date(now)))return false;
      const scheduled=a.nga||(a.at&&(!a.data||String(a.at).slice(0,10)===a.data)?a.at:"");
      if(scheduled&&(!Number.isFinite(Date.parse(scheduled))||Date.parse(scheduled)>now))return false;
      const body=bodyText(a),title=norm(a.titulli);
      return body.length>=120&&(body.match(/[\p{L}\p{N}]+/gu)||[]).length>=20&&norm(body)!==title&&!/^(?:redaksia e fjalës së shenjtë|burimi\s*:.*)$/.test(norm(body));
    }).sort((a,b)=>String(b.nga||b.data||b.at||"").localeCompare(String(a.nga||a.data||a.at||""))).filter(a=>{
      const date=dateOf(a),d=String(date).slice(0,10),raw=String(a.teksti||"");
      const keys=["id:"+a.id,...[a.urlBurimi,a.urlBurimiOrigjinal,...(Array.isArray(a.sourceAliases)?a.sourceAliases:[]),a.url].map(urlKey),a.event_id?"event:"+a.event_id:""].filter(Boolean);
      if(raw.length>=300&&/^\d{4}-\d\d-\d\d$/.test(d)){const t=raw.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();if(t.length>=320)keys.push("body:"+d+":"+t);}
      if(keys.some(k=>seen.has(k)))return false;keys.forEach(k=>seen.add(k));
      const t=Date.parse(String(date).length===10||/T00:00:00/.test(String(date))?String(date).slice(0,10)+"T23:59:00":date);
      return (a.pin&&Date.parse(a.pin)>now)||(Number.isFinite(t)&&t>now-864e5);
    });
  }
function publicEditorialNews(layer,now=Date.now()){return completeEditorialNews(layer?.lajme||[],now,a=>!!layer.karta?.["#/lajmi/"+a.id]?.hid);}
async function notifyRun() {
  if (self.Notification && Notification.permission !== "granted") return;
  const st = await nState(), now = new Date(), day = isoDay(now);
  const on = (k) => !st.prefs || st.prefs[k] !== false;
  const show = (tag, title, body, route) => self.registration.showNotification(title, { body, tag, icon: "icons/icon-192.png", badge: "icons/icon-192.png", data: { route } });
  if (now.getHours() >= 20 && st.gz !== day) { st.gz = day; if (on("gazeta")) await show("gazeta", "🗞 Gazeta e ditës gati", "Fjala e Shenjtë · lajmet e sotme", "#/gazeta"); }
  if (now.getDay() === 0 && now.getHours() >= 20 && st.wk !== day) { st.wk = day; if (on("javore")) await show("javore", "⛪ Gazetat e javës dolën", "Mitropolitë, Fanari dhe Vatikani · lajmet e kësaj jave", "#/gazetat"); }
  const layer=await getJson("data/admin/shtresa.json");
  if(layer && Array.isArray(layer.lajme)) {
    const editorial=publicEditorialNews(layer,now.getTime());
    if(Array.isArray(st.editorialNewsSeen)){
      const seen=new Set(st.editorialNewsSeen),fresh=editorial.filter(n=>!seen.has(n.id));
      if(fresh.length&&on("news"))await show("lajme","📰 Lajm i ri",fresh[0].titulli+(fresh.length>1?` (+${fresh.length-1})`:""),"#/lajmi/"+encodeURIComponent(fresh[0].id));
    }
    // Faza e parë vetëm krijon bazën; nuk bombardon lexuesin me lajme të vjetra.
    st.editorialNewsSeen=remember(st.editorialNewsSeen||[],editorial.map(n=>n.id),600);
  }
  // Shërbesat live: shërbesa më e re e Radio Ngjallja (kur ka nisur ose po nis)
  const lv = await getJson("data/transmetimet.json");
  if (lv) {
    const svcs = (lv.videos || []).filter((v) => v && v.id && v.svc && Date.parse(v.date) <= Date.now() + 15 * 6e4);
    const svc = svcs[0];
    if (svc && st.liveSeen && !st.liveSeen.includes(svc.id) && Date.now() - Date.parse(svc.date) < 3 * 36e5 && on("live")) await show("live", "🔴 LIVE · Radio Ngjallja", svc.title, "#/transmetime");
    st.liveSeen = remember(st.liveSeen || (st.live ? [st.live] : []), svcs.map((v) => v.id), 300);
  }
  // Kinemaja: film, seri ose episod i ri + premierat që ke ruajtur
  const kn = await getJson("data/kinema.json");
  if (kn) {
    const keys = [], names = {};
    (kn.items || []).forEach((x) => {
      if (!x || !x.id || x.statusi === "së shpejti") return;
      keys.push("t:" + x.id); names["t:" + x.id] = (x.tipi === "seri" || x.tipi === "serial" ? "Seri e re: " : "Film i ri: ") + x.titulli;
      (x.episodet || []).forEach((e) => { const k = "e:" + x.id + ":" + (e.id || e.nr); keys.push(k); names[k] = "Episod i ri: " + (e.titulli || "") + " · " + x.titulli; });
    });
    if (st.kn) {
      const old = new Set(st.kn), fresh = keys.filter((k) => !old.has(k));
      if (fresh.length && on("kinema")) await show("kinema", "🎬 E re në Kinema", names[fresh[0]] + (fresh.length > 1 ? ` (+${fresh.length - 1})` : ""), "#/kinema");
    }
    st.kn = remember(st.kn, keys, 4000);   // bashkim: një titull që mungon përkohësisht s'njoftohet sërish kur kthehet
  }
  if (on("kinema")) for (const r of st.knRemind || []) {
    if (r.d === day && now.getHours() >= 9 && !(st.knDone || []).includes(r.id)) { st.knDone = (st.knDone || []).concat(r.id).slice(-60); await show("kn-" + r.id, "🎬 Premiera sot në Kinema", r.t || "", "#/kinema/t/" + encodeURIComponent(r.id)); }
  }
  await nState(st);
}
async function savePrefs(d) { const st = await nState(); st.prefs = d.fsPrefs; if (Array.isArray(d.knRemind)) st.knRemind = d.knRemind; await nState(st); }
self.addEventListener("periodicsync", (e) => { if (e.tag === "fs-check") e.waitUntil(notifyCheck()); });
self.addEventListener("message", (e) => {
  const job = e.data === "fs-check" ? notifyCheck() : e.data && e.data.fsPrefs ? savePrefs(e.data) : null;
  if (job && e.waitUntil) e.waitUntil(job);
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const route = (e.notification.data && e.notification.data.route) || "#/";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => {
    const c = cs.find((x) => "focus" in x);
    if (c) { c.postMessage({ fsOpen: String(route).replace(/^#/, "") }); return c.focus(); }
    return self.clients.openWindow("./?n=1" + route);   // nga njoftimi: hapet te faqja e tij, jo te Kreu
  }));
});

