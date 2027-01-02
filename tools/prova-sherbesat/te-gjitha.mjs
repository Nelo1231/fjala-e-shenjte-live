// Provat e Shërbesave, të gjitha njëra pas tjetrës (rreth 9 minuta):  node tools/prova-sherbesat/te-gjitha.mjs
// Vetëm një pjesë:  node tools/prova-sherbesat/te-gjitha.mjs psalmi50   (psalmi50 · sjellja · qasshmeria · fjalet · paletat · gabimet)
// Integriteti i tekstit para/pas një ndryshimi:
//   1. para:  node fotografo-tekstin.mjs 8812 para.json dated 0     (grupet: dated, books, other, computed, hier; gjuha 0 shqip, 1 greqisht, 2 paralel)
//   2. pas:   node fotografo-tekstin.mjs 8812 pas.json dated 0
//   3. node krahaso-tekstin.mjs para.json=pas.json    → «me tekst tjetër 0»
import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url";
const here = fileURLToPath(new URL(".", import.meta.url)), root = fileURLToPath(new URL("../..", import.meta.url)), port = 8900 + Math.floor(Math.random() * 90), only = process.argv[2];
const run = (cmd, args) => new Promise((r) => { let o = ""; const p = spawn(cmd, args, { cwd: here }); p.stdout.on("data", (d) => o += d); p.stderr.on("data", (d) => o += d); p.on("close", (code) => r([code, o])); });
const srv = spawn(process.platform === "win32" ? "py" : "python3", [...(process.platform === "win32" ? ["-3"] : []), "serveri.py", root, String(port), "sw"], { cwd: here, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 1500));
const P = [["psalmi50", "psalmi50-kryeradhet.mjs", ["0", "dated+books"]], ["psalmi50", "psalmi50-kryeradhet.mjs", ["2", "p50"]], ["psalmi50", "psalmi50-kryeradhet.mjs", ["1", "p50"]],
  ["sjellja", "sjellja.mjs", ["permbajtja,kerkimi"]], ["sjellja", "sjellja.mjs", ["vendi"]], ["sjellja", "sjellja.mjs", ["gjeresi"]], ["qasshmeria", "qasshmeria.mjs", ["pamja"]], ["qasshmeria", "qasshmeria.mjs", ["tastiera,levizja,pantinternet"]], ["fjalet", "fjale.mjs", []], ["fjalet", "skedat.mjs", []], ["paletat", "paletat.mjs", []], ["gabimet", "provo-perseri.mjs", []]];
let bad = 0;
for (const [g, f, a] of P) { if (only && only !== g) continue; const [code, o] = await run(process.execPath, [f, String(port), ...a]); const fail = code !== 0 || /^GABIM/m.test(o) || /kryeradhë \d+ dyshkronjësha të ndara gabim [1-9]/.test(o) || [...o.matchAll(/në një paragraf (\d+) në rregull (\d+)/g)].some((m) => m[1] !== m[2]); if (fail) bad++; console.log((fail ? "✗ " : "✓ ") + f + " " + a.join(" ") + "\n" + o.trim().split("\n").slice(-6).map((l) => "    " + l.slice(0, 220)).join("\n")); }
srv.kill(); console.log(bad ? `\n${bad} prova me gabime` : "\nTë gjitha kalojnë"); process.exit(bad ? 1 : 0);
