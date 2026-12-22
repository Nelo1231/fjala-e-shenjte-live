// Llogaria: kopja e profilit, e koduar në telefon para se të niset. Serveri mban vetëm tekst të palexueshëm:
// asnjë emër, email ose fjalëkalim. Punon vetëm kur projekti ka hapësirën KV me emrin PROFILET; pa të: 503.
const MAX=3000000, HEX=/^[a-f0-9]{64}$/;
const base={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, PUT, DELETE, OPTIONS","Access-Control-Allow-Headers":"Content-Type, X-Fjala-Celes, X-Fjala-Nr","Access-Control-Max-Age":"86400","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
const out=(o,status=200)=>new Response(JSON.stringify(o),{status,headers:{...base,"Content-Type":"application/json; charset=utf-8"}});
const sha=async(t)=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t)))].map((b)=>b.toString(16).padStart(2,"0")).join("");
const same=(a,b)=>{if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0};
export async function onRequest({request,params,env}){
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers:base});
 const kv=env&&env.PROFILET, id=(Array.isArray(params.id)?params.id.join("/"):params.id)||"";
 if(!kv)return out({on:false},503);
 if(!id)return request.method==="GET"?out({on:true}):out({error:"kerkesa"},405);
 const key=request.headers.get("X-Fjala-Celes")||"";
 if(!HEX.test(id)||!HEX.test(key))return out({error:"kerkesa"},400);
 const have=await kv.getWithMetadata(id,"text"), meta=have.metadata||null, tag=await sha(key);
 // i njëjti përgjigje për «nuk ka» dhe «çelës i gabuar»: askush s'mëson dot nëse një llogari ekziston
 if(meta&&!same(meta.k,tag))return out({error:"nuk u gjet"},404);
 if(request.method==="GET")return have.value===null?out({error:"nuk u gjet"},404):out({nr:meta.nr,at:meta.at,te:have.value});
 if(request.method==="DELETE"){if(have.value!==null)await kv.delete(id);return out({ok:true})}
 if(request.method!=="PUT")return out({error:"kerkesa"},405);
 if(+(request.headers.get("Content-Length")||0)>MAX)return out({error:"e madhe"},413);
 const text=await request.text();
 if(text.length>MAX)return out({error:"e madhe"},413);
 if(text.length<40||!/^[A-Za-z0-9+/=]+$/.test(text))return out({error:"kerkesa"},400);
 const nr=meta?meta.nr:0;
 if(+(request.headers.get("X-Fjala-Nr")||0)!==nr)return out({error:"ka te re",nr},409);   // telefoni tjetër ka ruajtur ndërkohë: bashkohen
 const m={k:tag,nr:nr+1,at:new Date().toISOString()};
 await kv.put(id,text,{metadata:m});
 return out({nr:m.nr,at:m.at});
}
