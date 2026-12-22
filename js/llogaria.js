/* Fjala e Shenjtë — LLOGARIA: e njëjta foto, shënime, pëlqime, qirinj dhe lexime në çdo telefon.
   Emri i përdoruesit dhe fjalëkalimi nuk largohen kurrë nga telefoni: prej tyre dalin tre çelësa (PBKDF2), kopja kodohet
   këtu (AES-GCM) dhe serveri mban vetëm tekst të palexueshëm. Shënimet për Rrëfim nuk hyjnë kurrë.
   Butonat dalin vetëm kur shërbimi është ndezur (functions/api/profili, hapësira KV «PROFILET»). */
(() => {
  "use strict";
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const API = (LOCAL && localStorage.getItem("fsl.api")) || "https://fjala.pages.dev/api/profili";
  const ME = "fsl.llogaria", ROUNDS = 600000;
  const enc = new TextEncoder(), dec = new TextDecoder();
  const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  const unhex = (s) => new Uint8Array((s.match(/../g) || []).map((x) => parseInt(x, 16)));
  const b64 = (u) => { let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  const unb64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  const me = () => { try { const m = JSON.parse(localStorage.getItem(ME) || "null"); return m && m.id && m.tok && m.key ? m : null; } catch (e) { return null; } };
  const setMe = (m) => { if (m) localStorage.setItem(ME, JSON.stringify(m)); else localStorage.removeItem(ME); };

  /* ---------- çfarë ruhet: e personit, jo e telefonit ---------- */
  const SKIP = /^fs\.(?:rr\.|author|err\.|news|lj\.|pga\.|photos\.|live\.|yt\.|sec3\.|art\.|scr\.|kn\.srv|kinema\.local|gz\.arch|ora\.loc|notif|kr\.auto|vp\.gj|ra\.|ota|fb|v8|sd-)|\.seen$|tok|secret|celes|çelës/i;
  const keep = (k, v) => !!k && k.startsWith("fs.") && !SKIP.test(k) && (v.length < 200000 || k.startsWith("fs.pf.photo.") && v.length < 400000);
  const data = () => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), v = localStorage.getItem(k); if (keep(k, v)) o[k] = v; } return o; };
  const sum = (o) => { let h = 5381; const s = JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]])); for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) >>> 0; return h + ":" + s.length; };
  // dy telefona: listat dhe fletoret bashkohen (asgjë s'humbet), vlerat e thjeshta merren nga kopja më e re
  const idOf = (x) => (x && typeof x === "object" ? x.id || x.at || JSON.stringify(x) : x);
  function join(mine, theirs, base) {
    const o = { ...theirs };
    for (const k in mine) {
      if (!(k in theirs)) { if (!(base && k in base)) o[k] = mine[k]; continue; }
      if (mine[k] === theirs[k]) continue;
      if (base && base[k] === mine[k]) continue;                    // këtu s'u prek: vlen ajo e telefonit tjetër
      if (base && base[k] === theirs[k]) { o[k] = mine[k]; continue; }
      try {
        const a = JSON.parse(mine[k]), b = JSON.parse(theirs[k]);
        if (Array.isArray(a) && Array.isArray(b)) { const s = new Set(b.map(idOf)); o[k] = JSON.stringify([...b, ...a.filter((x) => !s.has(idOf(x)))]); }
        else if (a && b && typeof a === "object" && typeof b === "object" && !Array.isArray(a) && !Array.isArray(b)) o[k] = JSON.stringify({ ...a, ...b });
      } catch (e) { /* mbetet ajo e serverit */ }
    }
    return o;
  }
  function apply(o) {
    const was = [];
    try { for (const k in o) { if (!keep(k, String(o[k]))) continue; const old = localStorage.getItem(k); if (old === o[k]) continue; was.push([k, old]); localStorage.setItem(k, o[k]); } }
    catch (e) { for (const [k, v] of was.reverse()) { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } throw new Error("hapesira"); }
    return was.length;
  }

  /* ---------- kodimi ---------- */
  async function derive(user, pass) {
    const u = user.normalize("NFKC").trim().toLowerCase();
    const raw = await crypto.subtle.importKey("raw", enc.encode(pass.normalize("NFKC")), "PBKDF2", false, ["deriveBits"]);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode("fjala-e-shenjte/llogaria/1/" + u), iterations: ROUNDS }, raw, 256));
    const hk = await crypto.subtle.importKey("raw", bits, "HKDF", false, ["deriveBits"]);
    const part = async (n) => hex(new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: new Uint8Array(32), info: enc.encode(n) }, hk, 256)));
    return { user: user.trim(), id: await part("id"), tok: await part("celes"), key: await part("kodi"), nr: 0 };
  }
  const aes = (m) => crypto.subtle.importKey("raw", unhex(m.key), "AES-GCM", false, ["encrypt", "decrypt"]);
  async function pack(m, o) {
    let z = enc.encode(JSON.stringify({ v: 1, at: new Date().toISOString(), data: o })), f = 0;
    if (window.CompressionStream) { z = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()); f = 1; }
    const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode(m.id) }, await aes(m), z));
    const all = new Uint8Array(13 + c.length); all[0] = f; all.set(iv, 1); all.set(c, 13); return b64(all);
  }
  async function unpack(m, t) {
    const all = unb64(t); let z = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.subarray(1, 13), additionalData: enc.encode(m.id) }, await aes(m), all.subarray(13)));
    if (all[0]) { if (!window.DecompressionStream) throw new Error("telefoni"); z = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()); }
    const j = JSON.parse(dec.decode(z)); if (!j || !j.data || typeof j.data !== "object") throw new Error("kopja"); return j.data;
  }

  /* ---------- rrjeti ---------- */
  async function call(m, method, body, nr) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
    try {
      const r = await fetch(API + "/" + m.id, { method, body, credentials: "omit", cache: "no-store", signal: ctl.signal, headers: { "X-Fjala-Celes": m.tok, ...(method === "PUT" ? { "X-Fjala-Nr": String(nr), "Content-Type": "text/plain" } : {}) } });
      return { status: r.status, j: await r.json().catch(() => ({})) };
    } finally { clearTimeout(t); }
  }
  let base = null;                                                  // gjendja e fundit e përbashkët (në kujtesë dhe në telefon)
  const BASE = "fsl.baza";
  const getBase = () => { if (!base) { try { base = JSON.parse(localStorage.getItem(BASE) || "null"); } catch (e) { base = null; } } return base; };
  // baza mban vetëm shenjat e vlerave të mëdha, që telefoni të mos mbajë gjithçka dy herë
  const setBase = (o) => { base = o; try { localStorage.setItem(BASE, JSON.stringify(o)); } catch (e) { localStorage.removeItem(BASE); } };
  let job = null, again = false;
  async function sync() {
    if (job) { again = true; return job; }
    job = (async () => {
      const m = me(); if (!m || navigator.onLine === false) return { ok: false };
      let changed = 0;
      for (let i = 0; i < 4; i++) {
        const g = await call(m, "GET");
        if (g.status !== 200 && g.status !== 404) return { ok: false, status: g.status };
        let nr = 0, theirs = null;
        if (g.status === 200) { nr = g.j.nr; if (nr !== m.nr || !getBase()) theirs = await unpack(m, g.j.te); }
        const mine = data();
        if (theirs) { const o = join(mine, theirs, m.nr ? getBase() : null); changed += apply(o); }
        const now = data();
        if (nr && (theirs ? sum(now) === sum(theirs) : getBase() && sum(now) === sum(getBase()))) { setBase(now); setMe({ ...m, nr, at: g.j.at }); return { ok: true, changed }; }
        const p = await call(m, "PUT", await pack(m, now), nr);
        if (p.status === 200) { setBase(now); setMe({ ...m, nr: p.j.nr, at: p.j.at }); return { ok: true, changed }; }
        if (p.status !== 409) return { ok: false, status: p.status };
        m.nr = nr;
      }
      return { ok: false };
    })().catch((e) => ({ ok: false, error: e && e.message })).finally(() => { job = null; if (again) { again = false; later(4000); } });
    return job;
  }
  let tm = 0; const later = (ms) => { clearTimeout(tm); tm = setTimeout(() => { if (me()) sync(); }, ms); };
  document.addEventListener("visibilitychange", () => { if (me()) later(document.hidden ? 0 : 1500); });
  addEventListener("online", () => later(3000));
  if (me()) later(6000);

  /* ---------- faqja ---------- */
  let on = null;
  const active = () => on || (on = fetch(API, { credentials: "omit", cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((j) => !!(j && j.on)).catch(() => false).then((v) => { if (!v) on = null; return v; }));
  const svg = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
  function sheet(H, done) {
    const el = document.createElement("div"); el.className = "pf-as llg"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Llogaria");
    let fresh = true;
    const shut = () => { el.remove(); done && done(); };
    const draw = () => {
      const m = me();
      el.innerHTML = m ? `<div class="pf-as-card llg-c"><h2>Llogaria</h2><p><b>${H.esc(m.user)}</b><br>${m.at ? "Ruajtur më " + new Date(m.at).toLocaleString("sq-AL", { dateStyle: "medium", timeStyle: "short" }) : "Ende e paruajtur"}</p>
          <p class="llg-m" role="status"></p><button type="button" data-a="sync">${svg("i-refresh")}<span>Ruaj tani</span></button><button type="button" data-a="out">${svg("i-back")}<span>Dil nga ky telefon</span></button><button type="button" data-a="del">${svg("i-close")}<span>Fshi llogarinë nga serveri</span></button><button type="button" data-a="x"><span>Mbyll</span></button></div>`
        : `<form class="pf-as-card llg-c"><h2>${fresh ? "Krijo llogarinë" : "Hyr në llogari"}</h2>
          <p>${fresh ? "Fotoja, shënimet, pëlqimet, qirinjtë dhe leximet ruhen të koduara dhe dalin në çdo telefon ku hyn. Shënimet për Rrëfim nuk dërgohen kurrë." : "Shkruaj të njëjtin emër dhe fjalëkalim: të dhënat e tua dalin edhe në këtë telefon."}</p>
          <label>Emri i përdoruesit<input name="u" required minlength="3" maxlength="60" autocomplete="username" autocapitalize="none" spellcheck="false"></label>
          <label>Fjalëkalimi<input name="p" type="password" required minlength="10" maxlength="200" autocomplete="${fresh ? "new-password" : "current-password"}"></label>
          ${fresh ? `<label>Fjalëkalimi përsëri<input name="p2" type="password" required minlength="10" maxlength="200" autocomplete="new-password"></label><p class="llg-w">Fjalëkalimin e di vetëm ti. Po ta harrosh, askush nuk i hap dot të dhënat.</p>` : ""}
          <p class="llg-m" role="status"></p><button type="submit" class="btn primary">${fresh ? "Krijo dhe ruaj" : "Hyr"}</button>
          <button type="button" data-a="sw"><span>${fresh ? "Kam llogari: hyr" : "Krijo llogari të re"}</span></button><button type="button" data-a="x"><span>Anulo</span></button></form>`;
    };
    const say = (t) => { const p = el.querySelector(".llg-m"); if (p) p.textContent = t; };
    const busy = (v) => el.querySelectorAll("button, input").forEach((b) => { b.disabled = v; });
    el.addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target, u = f.u.value.trim(), p = f.p.value;
      if (u.length < 3 || p.length < 10) return say("Emri: së paku 3 shkronja. Fjalëkalimi: së paku 10.");
      if (fresh && p !== f.p2.value) return say("Dy fjalëkalimet nuk janë njësoj.");
      busy(true); say("Një çast…");
      try {
        const m = await derive(u, p), g = await call(m, "GET");
        if (fresh && g.status === 200) { busy(false); return say("Kjo llogari ekziston. Prek «Kam llogari: hyr»."); }
        if (!fresh && g.status === 404) { busy(false); return say("Emri ose fjalëkalimi nuk është i saktë."); }
        if (g.status !== 200 && g.status !== 404) throw new Error("rrjeti");
        localStorage.removeItem(BASE); base = null; setMe(m);
        const r = await sync();
        if (!r.ok) { setMe(null); throw new Error(r.error || "rrjeti"); }
        H.toast(fresh ? "Llogaria u krijua" : "Mirë se u ktheve");
        if (r.changed) { setTimeout(() => location.reload(), 700); return; }
        shut();
      } catch (err) { busy(false); say(err && err.message === "hapesira" ? "Telefoni s'ka vend të lirë." : "Nuk u lidh dot. Provo përsëri me internet."); }
    });
    el.addEventListener("click", async (e) => {
      if (e.target === el) return shut();
      const b = e.target.closest("[data-a]"); if (!b) return;
      const a = b.dataset.a;
      if (a === "x") return shut();
      if (a === "sw") { fresh = !fresh; return draw(); }
      if (a === "sync") { busy(true); say("Po ruhet…"); const r = await sync(); draw(); say(r.ok ? "U ruajt" : "Nuk u ruajt. Provo përsëri me internet."); if (r.changed) setTimeout(() => location.reload(), 700); return; }
      if (a === "out") { busy(true); await sync(); setMe(null); localStorage.removeItem(BASE); base = null; H.toast("Dole nga llogaria"); return shut(); }
      if (a === "del") {
        if (!confirm("Të fshihet llogaria nga serveri? Të dhënat në këtë telefon mbeten; në telefonat e tjerë nuk do të hyhet më.")) return;
        busy(true); const r = await call(me(), "DELETE").catch(() => null);
        if (r && r.status === 200) { setMe(null); localStorage.removeItem(BASE); base = null; H.toast("Llogaria u fshi"); return shut(); }
        busy(false); say("Nuk u fshi. Provo përsëri me internet.");
      }
    });
    draw(); document.body.append(el); const i = el.querySelector("input, button"); i && i.focus({ preventScroll: true });
  }
  function controls(H, box) {
    active().then((v) => {
      if ((!v && !me()) || !box.isConnected) return;
      const b = document.createElement("button"); b.type = "button"; b.className = "pfs-row";
      const draw = () => { const m = me(); b.innerHTML = `<span class="pfs-ic">${svg("i-lock")}</span><span class="pfs-l">Llogaria</span><em class="pfs-v">${m ? H.esc(m.user) : "Krijo ose hyr"}</em><i class="pfs-chev" aria-hidden="true">›</i>`; };
      draw(); box.prepend(b); b.addEventListener("click", () => sheet(H, draw));
    });
  }
  window.FSLlogaria = Object.freeze({ controls, sync, active });
})();
