const ROOT="https://fjala.pages.dev/";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const plain=s=>String(s??"").replace(/<[^>]*>/g," ").replace(/[*_#]/g,"").replace(/\s+/g," ").trim();
const desc=s=>{const t=plain(s);return t.length>180?t.slice(0,180).replace(/\s+\S*$/,"")+"…":t};
function cover(s){try{const u=new URL(s||"icons/icon-maskable-512.png",ROOT);if(u.origin==="https://nelo1231.github.io"&&u.pathname.startsWith("/fjala-e-shenjte-live/"))return new URL(u.pathname.slice("/fjala-e-shenjte-live/".length)+u.search,ROOT).href;if(u.protocol==="https:")return u.href}catch(_){}return ROOT+"icons/icon-maskable-512.png"}
function page(a,id){
 const url=ROOT+"share/lajmi/"+encodeURIComponent(id), dest=ROOT+(a?"#/lajmi/"+encodeURIComponent(id):"#/kreu/lajmet");
 const title=a?plain(a.titulli):"Fjala e Shenjtë", description=a?desc(a.teksti||a.pershkrimi||title):"Lajmet e Fjala e Shenjtë.",img=cover(a?.foto);
 const tags={"og:type":a?"article":"website","og:site_name":"Fjala e Shenjtë","og:locale":"sq_AL","og:title":title,"og:description":description,"og:url":url,"og:image":img,"og:image:alt":title};
 const tw={"twitter:card":"summary_large_image","twitter:title":title,"twitter:description":description,"twitter:image":img};
 return `<!doctype html><html lang="sq"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} | Fjala e Shenjtë</title><link rel="canonical" href="${esc(url)}"><meta name="description" content="${esc(description)}">${Object.entries(tags).map(([k,v])=>`<meta property="${k}" content="${esc(v)}">`).join("\n")}${Object.entries(tw).map(([k,v])=>`<meta name="${k}" content="${esc(v)}">`).join("\n")}<style>body{margin:0;background:#171d20;color:#f4e8d2;font-family:Georgia,serif;text-align:center}main{max-width:640px;margin:10vh auto;padding:24px}img{max-width:100%;max-height:55vh;object-fit:contain;border-radius:12px}a{color:inherit;font-size:18px}h1{color:#ff7777}</style></head><body><main><img src="${esc(img)}" alt=""><h1>${esc(title)}</h1><p>${esc(description)}</p><a href="${esc(dest)}" id="read">Lexo në Fjala e Shenjtë</a></main><script>location.replace(document.getElementById("read").href)</script></body></html>`;
}
export async function onRequest({request,env,params}){
 if(!["GET","HEAD"].includes(request.method))return new Response("Method not allowed",{status:405,headers:{Allow:"GET, HEAD"}});
 const id=String(params.id||"");if(!/^[A-Za-z0-9_-]{1,180}$/.test(id))return new Response("Not found",{status:404});
 let a=null;
 try{
  const read=async p=>{try{const r=await p();if(!r.ok)return null;const d=await r.json();return d?.v===1&&Array.isArray(d.lajme)?d:null}catch(_){return null}};
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),4000);
  const [asset,main]=await Promise.all([read(()=>env.ASSETS.fetch(new URL("/data/admin/shtresa.json",request.url))),read(()=>fetch("https://raw.githubusercontent.com/Nelo1231/fjala-e-shenjte-live/main/data/admin/shtresa.json?t="+Math.floor(Date.now()/30000),{signal:ctl.signal,credentials:"omit"}))]);clearTimeout(timer);
  const d=!asset?main:!main||String(asset.updated||"")>=String(main.updated||"")?asset:main;
  if(!d)throw Error("overlay");
  a=(d.lajme||[]).find(x=>x&&x.id===id&&x.titulli&&!x.hid&&(!x.nga||Date.parse(x.nga)<=Date.now()));if(d.karta?.["#/lajmi/"+id]?.hid)a=null
 }catch(_){return new Response("Provo përsëri",{status:503,headers:{"Retry-After":"30","Cache-Control":"no-store"}})}
 return new Response(request.method==="HEAD"?null:page(a,id),{status:a?200:404,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":a?"public, max-age=120":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}});
}
