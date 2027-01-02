// «Çfarë ka tani?»: shenja e versionit të fundit të degës main, në pak bajt. Telefonat e pyesin çdo pak sekonda dhe
// marrin skedarët vetëm kur shenja ndryshon, me adresën e saktë të versionit (pa kopje të vonuara të CDN-së).
// Lexohet lista publike e degëve të depos; asnjë e dhënë për përdoruesin nuk pranohet e nuk ruhet.
const REFS = "https://github.com/Nelo1231/fjala-e-shenjte-live.git/info/refs?service=git-upload-pack";
const KEY = "https://fjala.pages.dev/api/tani";
const HEAD = { "Access-Control-Allow-Origin": "*", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer", "Content-Type": "application/json; charset=utf-8" };
const reply = (status, sha) => new Response(JSON.stringify({ sha }), { status, headers: { ...HEAD, "Cache-Control": sha ? "public, max-age=3" : "no-store" } });
export async function onRequest({ request, waitUntil }) {
  if (request.method !== "GET") return reply(405, "");
  const key = new Request(KEY);
  let cache = null;
  try { cache = caches.default; const hit = await cache.match(key); if (hit) return hit; } catch (_) { cache = null; }
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 6000);
  try {
    const r = await fetch(REFS, { signal: ctl.signal, headers: { "User-Agent": "git/2.40 (fjala-e-shenjte)" } });
    if (!r.ok || !r.body) return reply(502, "");
    // dega main është ndër rreshtat e parë: lexohet vetëm deri aty
    const rd = r.body.getReader(), dec = new TextDecoder();
    let text = "", m = null;
    while (!m && text.length < 2e5) {
      const { value, done } = await rd.read(); if (done) break;
      text += dec.decode(value, { stream: true });
      m = /([0-9a-f]{40}) refs\/heads\/main\n/.exec(text);
    }
    rd.cancel().catch(() => {});
    if (!m) return reply(502, "");
    const res = reply(200, m[1]);
    if (cache && waitUntil) waitUntil(cache.put(key, res.clone()).catch(() => {}));
    return res;
  } catch (_) { return reply(503, ""); } finally { clearTimeout(tm); }
}
