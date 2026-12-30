// Numërues ditor atomik: pa të dhëna individuale; vetëm dita, kategoria dhe totali.
// Leximi i rezultateve bëhet nga pronari në panelin D1; nuk ka GET publik.
const SECTIONS = new Set(["sherbesat","shkrimi","ikonat","lajmet","psaltiri","librat","muzika","kalendari","theniet","radioja"]);
const ORIGINS = new Set(["https://fjala.pages.dev","https://nelo1231.github.io","https://appassets.androidplatform.net"]);
function response(status, origin) {
  const headers = {"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","Vary":"Origin"};
  if (ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
  }
  return new Response(null,{status,headers});
}
export async function onRequest({request,env}) {
  const origin=request.headers.get("Origin") || "";
  if (!ORIGINS.has(origin)) return response(403,origin);
  if (request.method === "OPTIONS") return response(204,origin);
  if (request.method !== "POST") return response(405,origin);
  if (request.headers.get("Sec-GPC")==="1" || request.headers.get("DNT")==="1") return response(204,origin);
  if (!/^text\/plain(?:;|$)/i.test(request.headers.get("Content-Type") || "") ||
      +(request.headers.get("Content-Length") || 0)>20) return response(400,origin);
  // Kufizo trupin para leximit të plotë. Prano vetëm kategoritë e fiksuara.
  const reader=request.body?.getReader();
  if (!reader) return response(400,origin);
  let body="", n=0;
  try {
    const decoder=new TextDecoder("utf-8",{fatal:true});
    for (;;) {
      const {value,done}=await reader.read(); if(done)break;
      n+=value.byteLength; if(n>20){await reader.cancel();return response(400,origin);}
      body+=decoder.decode(value,{stream:true});
    }
    body+=decoder.decode();
  } catch (_) { return response(400,origin); }
  if (!SECTIONS.has(body)) return response(400,origin);
  if (!env?.STATISTIKAT) return response(503,origin);
  // Ky format i datës i përket Shqipërisë, jo identitetit/vendndodhjes së vizitorit.
  const date=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Tirane",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  try {
    await env.STATISTIKAT.prepare(
      "INSERT INTO hapjet(dita,kategoria,hapje) VALUES(?,?,1) ON CONFLICT(dita,kategoria) DO UPDATE SET hapje=hapje+1"
    ).bind(date,body).run();
    return response(204,origin);
  } catch (_) { return response(503,origin); }
}
