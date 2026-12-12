// Mbledh shërbesat e shfaqura për tools/kontrollo_sherbesat.py --dump DOSJE.
// Në faqen e aplikacionit (localhost) me një marrës POST në 127.0.0.1:8799 që ruan trupin si <tag>.json:
//   eval(teksti i këtij skedari); __runAll([['2026-12-01','2026-12-31']], ['mbr','men','lit'], 'r_');
// injektohet në faqe: window.__harvest(from, to, kinds, tag) → POST te 127.0.0.1:8799/<tag>
window.__harvest = async function (from, to, kinds, tag) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const out = [];
  const t0 = Date.now();
  for (let d = new Date(from + "T12:00:00"); iso(d) <= to; d.setDate(d.getDate() + 1)) {
    for (const k of kinds) {
      const old = document.querySelector(".sun-body");
      if (old) old.setAttribute("data-old", "1");
      const want = `#/sherbesa-dites/${iso(d)}/${k}`;
      if (location.hash === want) location.hash = "#/";
      await sleep(10);
      location.hash = want;
      let v = null, w = 0;
      while (w < 30000) {
        await sleep(40); w += 40;
        const sb = document.querySelector(".sun-body:not([data-old])");
        if (sb) { v = sb.querySelector(".verses"); break; }
      }
      await sleep(60);
      if (!v) {   // riprovo një herë
        location.hash = "#/"; await sleep(300); location.hash = want;
        for (w = 0; w < 30000 && !v; w += 40) { await sleep(40); const sb = document.querySelector(".sun-body:not([data-old])"); if (sb) v = sb.querySelector(".verses"); }
        await sleep(60);
      }
      if (!v) { out.push({ date: iso(d), kind: k, err: "timeout" }); continue; }
      const tab = ([...document.querySelectorAll(".sun-seg .seg-a")].find((a) => a.getAttribute("aria-checked") === "true") || {}).getAttribute?.("href") || "";
      const boxes = new Map();
      const sel = "h1,h2,h3,h4,p,summary,.okto-src,li";
      const lines = [];
      v.querySelectorAll(sel).forEach((el) => {
        if (el.closest("summary") && el.tagName !== "SUMMARY") return;
        if (el.tagName === "P" && el.querySelector("p")) return;
        const bx = el.closest("details,.okto-st,.tip-men,.tip-grp,.okto-grp,.lit-var");
        let id = -1;
        if (bx) { if (!boxes.has(bx)) boxes.set(bx, boxes.size); id = boxes.get(bx); }
        const bc = bx ? (bx.tagName.toLowerCase() + "." + bx.className) : "";
        const t = (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim();
        lines.push([el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().replace(/\s+/g, ".") : ""), t, id, bc]);
      });
      out.push({ date: iso(d), kind: k, tab: tab.split("/").pop(), title: (document.querySelector(".sun-hero h2") || {}).textContent || "", n: lines.length, lines });
    }
  }
  const body = JSON.stringify(out);
  await fetch("http://127.0.0.1:8799/" + tag, { method: "POST", headers: { "Content-Type": "application/json" }, body });
  return { tag, services: out.length, bytes: body.length, ms: Date.now() - t0, errs: out.filter((x) => x.err).map((x) => x.date + x.kind) };
};
"ok";
window.__runAll = async function (months, kinds, prefix) {
  window.__prog = [];
  for (const [a, b] of months) {
    try { const r = await window.__harvest(a, b, kinds, prefix + a.slice(0, 7)); window.__prog.push(r); }
    catch (e) { window.__prog.push({ a, err: String(e) }); }
  }
  window.__prog.push("DONE");
  await fetch("http://127.0.0.1:8799/" + prefix + "DONE", { method: "POST", body: JSON.stringify(window.__prog) });
};
