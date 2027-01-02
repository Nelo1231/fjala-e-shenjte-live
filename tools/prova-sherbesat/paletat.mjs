// Kontrasti i shërbesave në çdo paletë ngjyrash të aplikacionit.  node paletat.mjs <porta>
import { chrome, pool } from "./shfletuesi.mjs"; import fs from "fs";
const src = fs.readFileSync(new URL("qasshmeria.mjs", import.meta.url), "utf8"); const CON = eval(src.slice(src.indexOf("const CON = ") + 12, src.indexOf("const TGT")).trim().replace(/;$/, ""));
const c = await chrome(9410 + Math.floor(Math.random() * 400)); const W = t => new Promise(r => setTimeout(r, t)); const B = "http://127.0.0.1:" + (process.argv[2] || 8812);
const p0 = await c.page({ base: B, dpr: 1 }); await p0.open("#/cilesimet"); await p0.until('document.querySelector("[data-th]")', 6000).catch(() => 0);
let L = await p0.ev('[...new Set([...document.querySelectorAll("[data-th]")].map(x=>x.dataset.th))]'); await p0.close(); L = L.filter(x => x !== "auto"); console.log("paleta", L.length, L.join(" "));
const J = []; for (const t of L) for (const r of ["#/sherbesa-dites/2026-12-27/men", "#/kendi-lutjes/liturgjia-joan"]) J.push([t, r]); let bad = 0;
await pool(J, 4, async ([t, r]) => { const p = await c.page({ base: B, dpr: 1, ls: { "fs-sd-el": "2", "fs.theme": JSON.stringify(t) } }); await p.open(r); await p.until('document.querySelector(".fsl .sd-initial")&&document.querySelector(".fsl-dock")', 15000); await W(1800); const v = await p.ev(CON); if (Object.keys(v.bad).length) { bad++; console.log("GABIM", t, r.slice(2, 16), JSON.stringify(v.bad).slice(0, 260)); } await p.close(); });
console.log("faqe", J.length, "gabime", bad); await c.end(); process.exit(bad ? 1 : 0);
