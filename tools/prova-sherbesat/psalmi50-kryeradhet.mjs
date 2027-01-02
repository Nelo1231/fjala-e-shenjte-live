// Psalmi 50 + kryeradhët + mbulimi greqisht, në çdo faqe.  node psalmi50-kryeradhet.mjs <porta> <gjuha> <grupi>
import { chrome } from "./shfletuesi.mjs"; import * as R from "./shtigjet.mjs"; import fs from "node:fs";
const [, , port, modes = "0", group = "dated+books+other"] = process.argv, N = 6;
const jobs = modes.split("").map(m => [m, group.split("+").flatMap(g => R[g])]); const c = await chrome(9410 + Math.floor(Math.random() * 400));
const EX = `(async()=>{const T0=performance.now();let last=-1,same=0,root=null;while(performance.now()-T0<12000){await new Promise(r=>setTimeout(r,70));root=[...document.querySelectorAll('.fsl')].find(x=>x.offsetParent&&!x.dataset.snapped);if(!root)continue;const n=root.innerHTML.length;if(${JSON.stringify(modes)}!=='0'&&!root.querySelector('.sd-el-par,.sd-el-isgr')&&performance.now()-T0<4000)continue;if(n===last){if(++same>=4)break}else{same=0;last=n}}
 if(!root)return null;root.dataset.snapped=1;const out={ps:[],run:[],ini:0,bad:[],dig:[],units:0,pair:0,all:0};
 const D=new Set(["DH","GJ","LL","NJ","RR","SH","TH","XH","ZH"]);
 root.querySelectorAll('p,.vs').forEach(p=>{if(!p.dataset.l)return;
  for(const b of (p.querySelector(':scope>.sd-el-pc')?p.querySelectorAll(':scope>.sd-el-pc'):[p])){const v=[...b.querySelectorAll('.ps-v')];if(v.length){out.ps.push([b.lang||(b.querySelector('.sd-el-gr')?'el':'sq'),v[0].dataset.v+'-'+v.at(-1).dataset.v,v.length===(+v.at(-1).dataset.v)-(+v[0].dataset.v)+1,v.every(x=>x.querySelectorAll('.sd-initial').length===1&&x.textContent.trim().startsWith(x.querySelector('.sd-initial').textContent))])}
   if(['himn','varg','tekst','qender'].includes(p.dataset.l)&&!v.length){const i=b.querySelectorAll('.sd-initial');if(i.length){out.ini++;const t=i[0].textContent;const nx=(i[0].nextSibling&&i[0].nextSibling.nodeValue||'').slice(0,1);if(b.lang!=='el'&&!p.classList.contains('sd-el-isgr')&&t.length===1&&D.has((t+nx).toUpperCase()))out.dig.push(b.textContent.trim().slice(0,40));if(t.length===2&&!D.has(t.toUpperCase()))out.bad.push(t)}out.units++}}
  if(p.matches('p:not(.svc-nt)')&&!p.closest('.svc-nt')&&['himn','varg','tekst','qender'].includes(p.dataset.l)&&p.textContent.trim().length>1){out.all++;if(p.matches('.sd-el-par,.sd-el-isgr'))out.pair++}});
 let r=0;root.querySelectorAll('p').forEach(p=>{if(p.classList.contains('ps-p'))r++;else if(r){out.run.push(r);r=0}});if(r)out.run.push(r);
 const heads=[...root.querySelectorAll('h2,h3,h4,h5,summary b')].filter(h=>/^(Psalmi 50|Ψαλμ.*(50|Ν΄))/i.test(h.textContent.trim())).length;out.h50=heads;return out})()`;
const res = [];
await Promise.all(jobs.flatMap(([m, L]) => { let i = 0; return Array.from({ length: Math.max(1, Math.round(N / jobs.length)) }, async () => { let p = null, k = 0;
  while (i < L.length) { const r = L[i++]; if (!p || ++k > 25) { if (p) await p.close(); k = 0; p = await c.page({ base: "http://127.0.0.1:" + port, dpr: 1, ls: { "fs-sd-el": m } }); await p.open(r); } else await p.ev(`document.querySelectorAll('.fsl').forEach(x=>x.dataset.snapped='1');location.hash=${JSON.stringify(r)}`).catch(() => 0);
    res.push([m, r, await p.ev(EX, 20000).catch(e => null), p.errs.splice(0)]); } if (p) await p.close(); }); }));
let ps = 0, okp = 0, ini = 0, dig = [], bad = [], none = [], err = [], miss = []; const cov = [];
for (const [m, r, o, e] of res) { if (e.length) err.push(r + e[0]); if (!o) { none.push(m + r); continue; } const L = m === "2" ? 2 : 1;
  for (const x of o.ps) { ps++; if (x[2] && x[3]) okp++; else miss.push(r + JSON.stringify(x)); } ini += o.ini; dig.push(...o.dig); bad.push(...o.bad);
  if (o.ps.length || o.run.length || o.h50) console.log(m, r, "h50:" + o.h50, o.ps.map(x => x[0] + x[1]).join(" "), o.run.length ? "paragrafë:" + o.run.join(",") : "");
  if (m === "2") cov.push([Math.round(o.pair / Math.max(1, o.all) * 100), r, o.pair + "/" + o.all]); }
console.log("faqe", res.length, "pa fletë", none.join(" "), "\npjesë Psalmi 50 në një paragraf", ps, "në rregull", okp, miss.join("\n"), "\nkryeradhë", ini, "dyshkronjësha të ndara gabim", dig.length, dig.slice(0, 5), "të gabuara", bad.slice(0, 5), "\ngabime", err.slice(0, 5));

if (cov.length) console.log("mbulimi greqisht <80%:", cov.filter(x => x[0] < 80).map(x => x.join(" ")).join("\n"));
await c.end(); process.exit(0);
