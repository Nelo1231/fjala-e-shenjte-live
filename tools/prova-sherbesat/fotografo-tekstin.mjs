// Fotografia e tekstit: njësi për njësi (etiketa, folësi, teksti) për çdo shërbesë dhe gjuhë.   node fotografo-tekstin.mjs <porta> <dalja> <grupi> <gjuhët> [hier]
import { chrome, pool } from "./shfletuesi.mjs"; import * as R from "./shtigjet.mjs"; import fs from "node:fs";
const [, , port, out, group, modes = "0", hier] = process.argv, N = +(process.env.N || 6);
const routes = group.split("+").flatMap(g => R[g]).filter(r => !process.env.VETEM || process.env.VETEM.split(",").includes(r.replace("#/", ""))); const jobs = modes.split("").flatMap(m => routes.map(r => [m, r]));
const c = await chrome(9410 + Math.floor(Math.random() * 400));
const EX = `(async()=>{const T0=performance.now();const sel=${group === "other" ? "'.mj-body, #paneMain .reader .verses'" : "'.sd-sheet[data-el-done], .el-sheet[data-el-done]'"};
  let last=-1,same=0,root=null;while(performance.now()-T0<12000){await new Promise(r=>setTimeout(r,70));root=[...document.querySelectorAll(sel)].find(x=>x.offsetParent&&!x.dataset.snapped);if(!root)continue;if((localStorage['fs-sd-el']||'0')!=='0'&&!root.querySelector('.sd-el-par,.sd-el-isgr')&&performance.now()-T0<6000)continue;const n=root.innerHTML.length;if(n===last){if(++same>=4)break}else{same=0;last=n}}
  if(!root)return null;root.dataset.snapped='1';
  const U=[],norm=s=>s.replace(/\\s+/g,' ').trim();const skip='.sd-el-seg,.pr-seg,.nt-bar,.sd-dl,.sd-pdf,.jst-x,.toc-wrap,.sd-kz,.sd-fama-picker,.score-btn,.psg-go,.psg-ic,svg,button,select,[data-sl-ui]';
  root.querySelectorAll('h1,h2,h3,h4,h5,h6,p,summary,.vs,li,blockquote').forEach(e=>{if(e.closest('[data-sl-ui],.toc-wrap,.nt-bar'))return;if(e.parentElement.closest('p,li,blockquote'))return;const k=e.cloneNode(true);k.querySelectorAll(skip).forEach(x=>x.remove());const t=norm(k.textContent);if(!t)return;const who=[...k.querySelectorAll('.sd-role,.who,.spk')].map(x=>norm(x.textContent)).join('|');const cl=[...e.classList].filter(x=>/^(pr-1|pr-n|svc-nt|rub|sd-[a-z]+|okto-[a-z]+|blk-[a-z]+|verse)$/.test(x)&&!/^sd-el/.test(x)).sort().join('.');U.push([e.tagName+(cl?'.'+cl:''),who,t])});
  const f=root.cloneNode(true);f.querySelectorAll(skip).forEach(x=>x.remove());return {u:U,flow:norm(f.textContent).replace(/ /g,'')}})()`;
const res = {}, errs = new Set(); let done = 0; const byMode = {}; jobs.forEach(j => (byMode[j[0]] ||= []).push(j[1]));
await Promise.all(Object.entries(byMode).flatMap(([m, L]) => { let i = 0; return Array.from({ length: Math.max(1, Math.round(N / modes.length)) }, async () => {
  let p = null, k = 0;
  while (i < L.length) { const r = L[i++];
    if (!p || ++k > 25) { if (p) await p.close(); k = 0; p = await c.page({ base: "http://127.0.0.1:" + port, dpr: 1, ls: { "fs-sd-el": m, ...(hier ? { "fs-pr-hier": "1" } : {}) } }); await p.open(r); } else await p.ev(`document.querySelectorAll('.sd-sheet,.el-sheet,.mj-body,#paneMain .verses').forEach(x=>x.dataset.snapped='1');location.hash=${JSON.stringify(r)}`).catch(() => 0);
    const v = await p.ev(EX, 20000).catch(e => null); if (v) res[m + " " + r] = v; else { res[m + " " + r] = { u: [], flow: "", none: 1 }; } p.errs.splice(0).forEach(e => errs.add(r + " " + e)); done++; }
  if (p) await p.close(); }); }));
fs.writeFileSync(out, JSON.stringify(res)); const V = Object.values(res);
console.log(out, "faqe", V.length, "bosh", Object.entries(res).filter(x => x[1].none).map(x => x[0]).slice(0, 12).join(" , "), "njësi", V.reduce((a, x) => a + x.u.length, 0), "gabime", [...errs].slice(0, 5).join("\n")); await c.end(); process.exit(0);
