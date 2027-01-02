// Krahason dy fotografi teksti.  node krahaso-tekstin.mjs para.json=pas.json
import fs from "node:fs";
let P = 0, bad = 0, U = 0, ch = 0, ud = 0; const show = +(process.env.S || 8);
for (const pair of process.argv.slice(2)) { const [a, b] = pair.split("="); const A = JSON.parse(fs.readFileSync(a)), B = JSON.parse(fs.readFileSync(b));
  for (const k of Object.keys(A)) { const x = A[k], y = B[k]; P++; if (!y) { console.log("MUNGON", k); bad++; continue; } U += x.u.length; ch += x.flow.length;
    if (x.u.length !== y.u.length || x.u.some((u, i) => u[1] !== y.u[i][1] || u[2].replace(/ /g, "") !== y.u[i][2].replace(/ /g, ""))) ud++;
    if (x.flow === y.flow) continue; bad++; if (bad > show) continue;
    let i = 0; while (i < x.flow.length && x.flow[i] === y.flow[i]) i++; let j = 0; while (j < x.flow.length - i && j < y.flow.length - i && x.flow.at(-1 - j) === y.flow.at(-1 - j)) j++;
    console.log("NDRYSHE", k, x.flow.length, y.flow.length, "\n   -", x.flow.slice(Math.max(0, i - 20), Math.min(x.flow.length - j, i + 160)), "\n   +", y.flow.slice(Math.max(0, i - 20), Math.min(y.flow.length - j, i + 160))); } }
console.log("konfigurime", P, "me tekst tjetër", bad, "me njësi a rol tjetër", ud, "njësi", U, "shkronja", ch);
