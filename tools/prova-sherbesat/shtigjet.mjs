import fs from "node:fs"; import { fileURLToPath } from "node:url";
const D = fileURLToPath(new URL("../../data/", import.meta.url));
const idx = JSON.parse(fs.readFileSync(D + "sherbesa-ditore.json", "utf8"));
export const dated = [], hier = [];
for (const d of Object.keys(idx).sort()) for (const t of idx[d]) {
  const doc = JSON.parse(fs.readFileSync(D + `sherbesa-ditore-${d}.json`, "utf8"))[t]; if (!doc) continue;
  const R = `#/sherbesa-dites/${d}/${t}`; dated.push(R); if (doc.hierarch) hier.push(R);
  for (const [a, x] of Object.entries(doc.alternates || {})) { dated.push(R + "/" + a); if (x.hierarch) hier.push(R + "/" + a); }
}
export const computed = []; // ditët pa tekst të datës: 3 ditë për muaj + festat
for (let m = 1; m <= 12; m++) for (const dd of [1, 6, 11, 15, 21, 25]) { const d = `2026-${String(m).padStart(2, "0")}-${String(dd).padStart(2, "0")}`; if (idx[d]) continue; for (const t of ["men", "lit", "mbr"]) computed.push(`#/sherbesa-dites/${d}/${t}`); }
for (const d of ["2026-04-05", "2026-04-10", "2026-04-12", "2026-05-24", "2026-05-31", "2026-02-23", "2026-03-20"]) for (const t of ["men", "lit", "mbr"]) computed.push(`#/sherbesa-dites/${d}/${t}`);
const kl = JSON.parse(fs.readFileSync(D + "kendi_lutjes.json", "utf8")).items.filter(x => x.html).map(x => "#/kendi-lutjes/" + (x.slug || x.id));
export const books = ["#/sherbesa/0/0", "#/sherbesa/0/1", "#/sherbesa/0/2", "#/sherbesa/1/0", "#/sherbesa/1/1", "#/sherbesa/1/2", "#/sherbesa/1/3", "#/pasdarka/0/0", "#/pasdarka/0/1", "#/akathisti/0/0", ...kl,
];

const J = f => JSON.parse(fs.readFileSync(D + f + ".json", "utf8"));
const all = (k, f = k) => J(f).sections.flatMap((s, a) => s.items.map((_, b) => `#/${k}/${a}/${b}`));
export const other = ["#/kungata/0/0", "#/kungata/1/0", ...all("liturgjia"), ...all("zbritesoret"), ...J("mujoret").items.map(x => "#/mujoret/" + encodeURIComponent(x.id))];

export const p50 = ["sherbesa/1/0","sherbesa/1/1","sherbesa/1/2","sherbesa/1/3","pasdarka/0/0","pasdarka/0/1","akathisti/0/0","kendi-lutjes/mengjesorja","kendi-lutjes/mesnata","kendi-lutjes/paraklisi-vogel","kendi-lutjes/bekimi-vogel-ujit","kendi-lutjes/liturgjia-joan","sherbesa-dites/2026-12-27/men","sherbesa-dites/2027-01-01/men","sherbesa-dites/2026-12-24/oret"].map(x => "#/" + x);
