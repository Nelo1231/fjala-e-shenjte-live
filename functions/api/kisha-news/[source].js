// Burimet publike të njëjta për web dhe Android; nuk pranojmë URL arbitrare.
// Për Radio Ngjallja kthejmë vetëm HTML si tekst, jo faqe aktive, që lexuesi të përdorë të njëjtën strukturë.
const RADIO="https://media.ngjallja.org/";
const KOASH="https://orthodoxalbania.org/2026/wp-json/wp/v2/posts?per_page=40&_embed=wp:featuredmedia&_fields=id,date,link,title,excerpt,content,_links,_embedded";
const common={"Access-Control-Allow-Origin":"*","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
const err=(status)=>new Response("Burimi nuk është i disponueshëm",{status,headers:{...common,"Cache-Control":"no-store","Content-Type":"text/plain; charset=utf-8"}});
export async function onRequest({request,params,waitUntil}){
 if(!["GET","HEAD"].includes(request.method))return err(405);
 const incoming=new URL(request.url), source=String(params.source||"");
 const path=incoming.searchParams.get("path")||"";
 if(source!=="koash"&&source!=="ngj")return err(404);
 if(source==="koash"&&path)return err(400);
 if(path&&!/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+){0,4}$/.test(path))return err(400);
 const target=source==="koash"?KOASH:RADIO+path;
 const key=new Request("https://fjala.pages.dev/api/kisha-news/"+source+(path?"?path="+encodeURIComponent(path):""));
 let cache;try{cache=caches.default;const hit=await cache.match(key);if(hit)return request.method==="HEAD"?new Response(null,{status:hit.status,headers:hit.headers}):hit}catch(_){}
 const ctl=new AbortController(), tm=setTimeout(()=>ctl.abort(),12000);
 try{
  const upstream=await fetch(target,{redirect:"manual",credentials:"omit",signal:ctl.signal,headers:{Accept:source==="koash"?"application/json":"text/html","User-Agent":"Fjala e Shenjte news reader"}});
  if(!upstream.ok)return err(502);
  const text=await upstream.text();if(!text||text.length>4e6)return err(502);
  if(source==="koash"){try{const d=JSON.parse(text);if(!Array.isArray(d))return err(502)}catch(_){return err(502)}}
  else if(!/<(?:html|body|div)\b/i.test(text)||!text.includes("Ngjallja"))return err(502);
  const headers={...common,"Content-Type":source==="koash"?"application/json; charset=utf-8":"text/plain; charset=utf-8","Cache-Control":"public, max-age="+(path?300:60)};
  const result=new Response(text,{headers});
  if(cache&&waitUntil)waitUntil(cache.put(key,result.clone()).catch(()=>{}));
  return request.method==="HEAD"?new Response(null,{headers}):result;
 }catch(_){return err(503)}finally{clearTimeout(tm)}
}
