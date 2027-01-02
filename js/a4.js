/* Shërbesat e ditës → A4 i faqosur (PDF), sipas modelit të Shërbesës së Shën Savës:
   titulli në qendër, rubrikat dhe rolet me të kuq, tingujt me të kuq (kapitale të vogla), himnet të drejtuara.
   Dy mënyra: «E plotë» (si në ekran, me pjesët e priftit dhe dhjakut) ose «Vetëm himnet» (pa litani, role, rubrika e dialog).
   Burimi është vetë shërbesa e vizatuar në ekran (.sun-body .verses): asnjë tekst i shtuar.
   Shfletuesi: dritare printimi → «Ruaj si PDF». Android: FSAndroid.savePdfHtml(html, emri) → PDF A4 te Download. */
(() => {
  "use strict";
  const RED = "#b0120d";
  const MUAJ = ["janar", "shkurt", "mars", "prill", "maj", "qershor", "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor"];
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tx = (el) => (el ? el.textContent : "").replace(/\s+/g, " ").trim();
  const plain = (h) => String(h || "").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  const isTone = (s) => /^(Ting\.|Ting\s|Tingulli\b)/.test(s);
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : s);

  // HTML i brendshëm i një paragrafi: vetëm theksimet dhe rreshtat e vargjeve, asgjë nga ndërfaqja
  function inl(n) {
    let out = "";
    n.childNodes.forEach((c) => {
      if (c.nodeType === 3) { out += esc(c.nodeValue); return; }
      if (c.nodeType !== 1) return;
      const t = c.tagName.toUpperCase(), cl = c.classList;
      if (t === "SVG" || t === "BUTTON" || t === "IMG" || t === "SCRIPT" || cl.contains("who") || cl.contains("spk") || (t === "STRONG" && cl.contains("sd-role")) || cl.contains("okto-src") || cl.contains("score-btn") || cl.contains("sun-full")) return;
      if (t === "BR") { out += "<br>"; return; }
      if (cl.contains("ps-v")) { out += `<span class="vl v5">${inl(c)}</span>`; return; }   // Psalmi 50: varg për varg
      if (cl.contains("vl")) { out += `<span class="vl">${inl(c)}</span>`; return; }
      if (cl.contains("vlab")) { out += `<b class="vlab">${inl(c)}</b>`; return; }
      if (cl.contains("star")) { out += `<span class="st">*</span>`; return; }
      if (t === "B" || t === "STRONG") { out += `<b>${inl(c)}</b>`; return; }
      if (t === "I" || t === "EM") { out += `<i>${inl(c)}</i>`; return; }
      if (t === "SUP") { out += `<sup>${inl(c)}</sup>`; return; }
      out += inl(c);
    });
    return out;
  }

  // shërbesa e ekranit → radhë blloqesh {k: lloji, h: html, g: grupi}
  // grupet: psg (psalmet e palosura), priv (uratat / «me zë të ulët»), read (leximet), var (pjesët e ndryshueshme të Liturgjisë), hy (himnet)
  // kz: te Mëngjesorja e datës, cila pjesë merret — «kanon» ose «zb» (zbritësoret); tjetra lihet jashtë
  // par: PDF paralel — paragrafët e çiftuar marrin edhe greqishten (window.FSEl nga app.js), rolet në të dyja anët
  function collect(root, kz, par) {
    const B = [];
    let pe = "", pr = "";
    const notesOn = !!root.closest(".nt-on");   // shënimet e fshehura në ekran nuk dalin as në A4
    let wc = false;   // folësi vazhdon: emri i tij s'përsëritet
    const add = (k, h, g, x) => { if (plain(h)) B.push(Object.assign({ k, h, g }, pe ? { el: pe, rl: pr } : null, x || {}, wc ? { wc } : null)); };
    const sumText = (sm, drop) => {
      if (!sm) return "";
      const s = sm.cloneNode(true);
      s.querySelectorAll("svg, .psg-go, .psg-ic" + (drop ? ", " + drop : "")).forEach((x) => x.remove());
      [...s.querySelectorAll("b, span")].forEach((x) => { if (/^(Shfaq|Fshih)$/.test(tx(x))) x.remove(); });
      return tx(s);
    };
    const walk = (el, g) => {
      for (const c of el.children) {
        pe = ""; pr = ""; wc = c.classList.contains("who-c");
        const t = c.tagName.toUpperCase(), cl = c.classList;
        if (t === "SVG" || t === "BUTTON" || t === "SCRIPT" || t === "STYLE" || t === "IMG" || t === "AUDIO" || t === "VIDEO") continue;
        if (cl.contains("okto-src") || cl.contains("score-btn") || cl.contains("sun-full")) continue;
        if (cl.contains("svc-nt") && !notesOn) continue;
        if (cl.contains("pr-seg") || cl.contains(document.documentElement.dataset.pr === "n" ? "pr-1" : "pr-n")) continue;   // një prift / disa priftërinj
        if (kz && cl.contains("sd-kz-part") && c.dataset.kz !== kz) continue;
        if (t === "DETAILS") {
          const sm = c.querySelector(":scope > summary");
          if (cl.contains("psg")) {
            const b = sm && sm.querySelector("b");
            const grp = cl.contains("sd-prayer") ? "priv" : "psg";
            if (par && b && window.FSEl?.heading) pe = window.FSEl.heading(b) || "";
            add(grp === "priv" ? "rubh" : "h3", esc(b ? tx(b) : sumText(sm, "small")), grp);
            const ps = b && /^Psalmi nistor$/i.test(tx(b)) && sm.querySelector("small"); if (ps) { pe = ""; add("sub", esc(tx(ps)), grp); }
            const body = c.querySelector(":scope > .psg-body") || c;
            walk(body, grp);
            continue;
          }
          if (cl.contains("lit-ur")) {
            add("rubh", esc(sumText(sm)), "priv");
            walk(c, "priv");
            continue;
          }
          if (cl.contains("lit-read") || cl.contains("prof")) {
            const ref = sm && sm.querySelector("small");
            add("readh", `${esc(sumText(sm, "small"))}${ref ? ` <span class="rf">${esc(tx(ref))}</span>` : ""}`, "read");
            walk(c, "read");
            continue;
          }
          add("h3", esc(sumText(sm, "small")), g);
          walk(c, g === "read" ? g : "hy");
          continue;
        }
        if (t === "SUMMARY") continue;
        if (cl.contains("urata-wrap")) { const ub = c.querySelector(".urata-body"); if (ub) walk(ub, "priv"); continue; }
        if (cl.contains("tip-men")) { c.querySelectorAll("p").forEach((p) => add("ref", inl(p), g)); continue; }
        if (/^H[1-6]$/.test(t)) {
          const hc = c.cloneNode(true);
          hc.querySelectorAll("small, svg").forEach((x) => x.remove());
          const h = inl(hc).trim();
          if (par && window.FSEl?.heading) pe = window.FSEl.heading(c) || "";
          add(t === "H1" ? "h1" : t === "H2" ? "h2" : t === "H3" || t === "H4" ? (isTone(tx(hc)) ? "tone" : "h3") : "h4", h, g);
          continue;
        }
        if (t !== "P") {
          walk(c, cl.contains("okto-st") ? "hy" : cl.contains("lit-var") ? "var" : g);
          continue;
        }
        const s = tx(c);
        if (!s) continue;
        if (par && window.FSEl) {
          pe = window.FSEl.of(c) || (["sd-tone","sd-date","sd-feast"].some(k => cl.contains(k)) && window.FSEl.heading ? window.FSEl.heading(c) : "") || "";
          if (pe) pr = [...c.querySelectorAll(":scope > .sd-role, :scope > .spk, :scope > .who")].map((x) => `<b>${esc(window.FSEl.role ? window.FSEl.role(tx(x)) : tx(x))}</b>`).join(" ");
        }
        if (cl.contains("sd-note")) { add("rubric", inl(c), g); continue; }
        if (cl.contains("sd-tone")) { add("tone", inl(c), g); continue; }
        const sdRole = c.querySelector(":scope > strong.sd-role");
        if (sdRole) { add("role", inl(c), g, { who: tx(sdRole).replace(/:\s*$/, "") }); continue; }
        if (cl.contains("sd-hymn")) { add("hymn", inl(c), g); continue; }
        if (cl.contains("okto-sub")) {
          if (isTone(s)) { const i = s.indexOf(" · "); add("tone", esc(i > 0 ? s.slice(0, i) : s), g); if (i > 0) add("pros", esc(s.slice(i + 3)), g); }
          else add("sub", esc(s), g);
          continue;
        }
        if (cl.contains("rub") || cl.contains("chant-tone")) { add(isTone(s) ? "tone" : g === "var" ? "rubv" : "rubric", inl(c), g); continue; }
        if (cl.contains("prok-h")) { add("prokh", inl(c), g); continue; }
        if (cl.contains("prok-p")) { add("prok", inl(c), g); continue; }
        if (cl.contains("prok-ton") || cl.contains("prok-ps")) { add("tone", inl(c), g); continue; }
        if (cl.contains("prok-v")) { add("prokv", inl(c), g); continue; }
        if (cl.contains("thv")) { add("verse", inl(c), g); continue; }
        if (cl.contains("lit-vv")) { add("verse", inl(c).replace(/^(Varg(?:u)?(?:\s+[IVXL]+)?\s*:)/, '<b class="vlab">$1</b>'), g); continue; }
        if (cl.contains("svc-dox") || cl.contains("okto-dox") || cl.contains("resp")) { add("dox", inl(c), g); continue; }
        if (cl.contains("blk-role")) {
          const w = c.querySelector(".who");
          add("role", inl(c), g, { who: cl.contains("cont") ? "" : tx(w) });
          continue;
        }
        const spk = c.firstElementChild && c.firstElementChild.classList.contains("spk") ? c.firstElementChild : null;
        if (spk) { add("role", inl(c).replace(/^\s+/, ""), g, { who: tx(spk).replace(/:\s*$/, "") }); continue; }
        if (cl.contains("dc")) { add("rubric", inl(c), g, { z: 1 }); continue; }
        if (cl.contains("blk-rubric") || cl.contains("blk-fast") || cl.contains("blk-saints")) { add("rubric", inl(c), g); continue; }
        if (cl.contains("blk-ref") || cl.contains("prof-ref")) { add("ref", inl(c), g); continue; }
        if (s.length < 140 && /^(Lavdi Atit|Tani e përherë)/.test(s)) { add("dox", inl(c), g); continue; }
        if (s.length < 50 && !/[.!?:;]$/.test(s) && /^(Përlëshoret|Përlëshorja|Hyjlindësoret|Hyjlindësorja|Bekimtoret|Ndenjësoret|Lavdërimet|Shkallësat|Vargëzimet|Stihirat|Kontaku|Shkurtorja)\b/.test(s)) { add("h3", inl(c), g); continue; }
        if (cl.contains("okto-p")) { add(g === "read" ? "read" : "hymn", inl(c), g); continue; }
        add(g === "read" ? "read" : g === "var" || g === "hy" ? "hymn" : "para", inl(c), g);
      }
    };
    walk(root, "");
    return B;
  }

  // «Vetëm himnet»: pa litanitë, rolet, rubrikat, dialogun e priftit/dhjakut/lexuesit, uratat, psalmet e lexuara dhe leximet.
  // Ajo që psalet nga kori (Fos ilaron, Kerubiku, Trishenjtori, «Ti meriton»…) mbetet si himn, pa emrin e rolit.
  const RESP = /^(Amin|Mëshiro, o Zot|Ty, o Zot|Falna, o Zot|Dhe në shpirtin|Dhe me shpirtin|Lavdi më Ty|I kemi te Zoti|I ka hije|Dhe të gjithë e të gjitha|E në jetë|Beko, o Atë|Aliluia)/i;
  const LV = { h1: 1, h2: 2, h3: 3, readh: 3, h4: 4, rubh: 4, tone: 5, sub: 5, prokh: 5, pros: 6 };
  function hymnsOnly(B) {
    const out = [];
    let zone = false;   // pas një roli: paragrafët e thjeshtë janë vazhdim i dialogut
    let cur = null;     // titulli i fundit (1–4) dhe sa nga përmbajtja e tij e drejtpërdrejtë mbeti
    let skipL = 0;      // leximet (Sinaksari, Ungjilli, Apostulli…) hiqen deri te titulli tjetër i po atij niveli
    for (const b of B) {
      const s = plain(b.h), L = LV[b.k];
      if (skipL && L && L <= skipL) skipL = 0;
      if (!skipL && L && L <= 4 && /^(Sinaksari|Ungjilli|Apostulli|Leximet|Leximi|Këndimi)/.test(s)) skipL = L;
      if (skipL) continue;
      if (cur && !(L && L <= 4)) cur.direct++;
      const keep = (x) => { out.push(x); if (L && L <= 4) { x.direct = 0; x.kept = 0; cur = x; } else if (cur) cur.kept++; };
      if (b.g === "psg" || b.g === "priv") { if (b.k === "role" || b.k === "para") zone = true; continue; }
      if (b.g === "read" && !/^prok/.test(b.k)) continue;
      switch (b.k) {
        case "role": {
          const kori = /^(Kori|Psalt|Populli)/i.test(b.who || "");
          if (kori && s.length >= 30 && !RESP.test(s) && !/^.{0,45}…$/.test(s)) { keep({ k: "hymn", h: b.h, g: b.g, el: b.el }); zone = false; }
          else zone = true;
          continue;
        }
        case "rubric": if (b.z) zone = true; continue;
        case "readh": case "read": case "rubh": continue;
        case "para": case "dox": if (!zone) keep(b); continue;
        default: zone = false; keep(Object.assign({}, b));
      }
    }
    return prune(out);
  }
  // titujt pa asgjë poshtë tyre hiqen: kur e gjithë përmbajtja e tyre ishte litani/dialog, ose kur nuk mbeti asnjë himn deri te titulli tjetër.
  // Titulli i madh pa përmbajtje të vetën (p.sh. «Vargjet e Pasvargjeve» → «Të shtunën në mbrëmje») mbetet kur pas tij vjen titull që mbetet.
  function prune(B) {
    const keep = new Array(B.length).fill(true);
    for (let i = B.length - 1; i >= 0; i--) {
      const b = B[i], L = LV[b.k];
      if (!L || b.k === "h1") continue;
      if (L <= 4 && b.direct > 0 && !b.kept) { keep[i] = false; continue; }
      let ok = false;
      for (let j = i + 1; j < B.length; j++) {
        if (!keep[j]) continue;
        const M = LV[B[j].k];
        if (!M) { ok = true; break; }
        if (M < L) break;
        if (M === L) { ok = L <= 3 && !b.direct && j === nextKept(keep, i); break; }
      }
      keep[i] = ok;
    }
    return B.filter((b, i) => keep[i]);
  }
  const nextKept = (keep, i) => { for (let j = i + 1; j < keep.length; j++) if (keep[j]) return j; return -1; };

  const ini = (h) => (/^\s*<b class="vlab"/.test(h) ? h : h.replace(/^((?:\s|<(?!b class="vlab")[^>]+>|[“"«(])*)(\p{L})/u, '$1<span class="ini">$2</span>'));
  function render(B, hymns, par) {
    let prev = "h";
    const one = (b) => {
      let h;
      switch (b.k) {
        case "h1": h = `<h2 class="h1">${b.h}</h2>`; break;
        case "h2": h = `<h2>${b.h}</h2>`; break;
        case "h3": case "readh": h = `<h3>${b.h}</h3>`; break;
        case "h4": h = `<h4>${b.h}</h4>`; break;
        case "rubh": h = `<p class="rubh">${b.h}</p>`; break;
        case "tone": h = `<p class="tone">${b.h}</p>`; break;
        case "pros": h = `<p class="pros">${b.h}</p>`; break;
        case "sub": h = `<p class="sub">${b.h}</p>`; break;
        case "prokh": h = `<p class="prokh">${b.h}</p>`; break;
        case "prok": h = `<p class="prok">${b.h}</p>`; break;
        case "verse": case "prokv": h = `<p class="vs">${b.h}</p>`; break;
        case "dox": h = `<p class="dox">${b.h}</p>`; break;
        case "rubric": case "rubv": h = `<p class="rub">${b.h}</p>`; break;
        case "ref": h = `<p class="ref">${b.h}</p>`; break;
        case "role": h = `<p class="role${b.who && !b.wc ? "" : " cont"}">${b.who && !b.wc ? `<span class="who">${esc(cap(b.who))}:</span> ` : ""}${b.h.replace(/^\s+/, "")}</p>`; break;
        case "hymn": h = `<p class="hy">${ini(b.h)}</p>`; break;
        case "read": h = `<p class="rd">${b.h}</p>`; break;
        default: h = `<p class="pa">${hymns || prev === "h" ? ini(b.h) : b.h}</p>`;
      }
      return h;
    };
    return B.map((b) => {
      let h = one(b);
      // paralel: greqisht majtas, shqip djathtas, në po atë rresht; të paçiftuarit mbeten në gjithë gjerësinë
      if (par && b.el) {
        // Psalmi 50: çdo varg greqisht në një rresht me vargun e vet shqip
        const A5 = b.h.split('<span class="vl v5">').slice(1), G5 = A5.length > 1 && window.FSLexo ? window.FSLexo.split50(b.el) : [];
        if (G5.length && G5.length === A5.length) {
          const sq = A5.map((x) => x.replace(/<\/span>\s*$/, "")), P = (x, i, lab) => `<p class="pa v5">${lab && !i ? lab : ""}${i ? x : ini(x)}</p>`, lb = b.rl && b.k !== "role" ? b.rl + " " : "";
          prev = "p";
          return par === "el" ? `<div class="gro" lang="el">${G5.map((x, i) => P(esc(x), i, lb)).join("")}</div>`
            : sq.map((x, i) => `<div class="pr v5"><div class="pg" lang="el">${P(esc(G5[i]), i, lb)}</div><div class="ps">${P(x, i, i ? "" : b.h.split('<span class="vl v5">')[0])}</div></div>`).join("\n");
        }
        const g = one(Object.assign({}, b, { h: (b.rl && b.k !== "role" ? b.rl + " " : "") + esc(b.el), who: b.k === "role" && b.rl ? plain(b.rl).replace(/:\s*$/, "") : b.who }));
        h = par === "el" ? `<div class="gro" lang="el">${g}</div>` : `<div class="pr"><div class="pg" lang="el">${g}</div><div class="ps">${h}</div></div>`;
      }
      prev = LV[b.k] ? "h" : "p";
      return h;
    }).join("\n");
  }

  const cssStr = (s) => `"${String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, " ")}"`;
  function css(run) {
    return `@page { size: A4; margin: 20mm 19mm 18mm 21mm;
  @top-right { content: ${cssStr(run)}; width: 100%; text-align: right; vertical-align: bottom; padding-bottom: 2.2mm; margin-bottom: 4mm; border-bottom: .6pt solid ${RED}; font: italic 9.5pt "EB Garamond", Garamond, Georgia, serif; color: ${RED}; }
  @bottom-center { content: counter(page); font: 10pt "EB Garamond", Garamond, Georgia, serif; color: #222; }
}
@page :first { @top-right { content: none; border: 0; } }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font-family: "EB Garamond", Garamond, Georgia, "Times New Roman", serif; font-size: 12.5pt; line-height: 1.3; color: #111; hyphens: none; -webkit-hyphens: none; font-kerning: normal; font-variant-ligatures: common-ligatures; }
@media screen { html { background: #7d7b78; } .sheet { background: #fff; width: 210mm; min-height: 297mm; margin: 14px auto; padding: 20mm 19mm 18mm 21mm; box-sizing: border-box; box-shadow: 0 3px 16px #0006; } }
.tb { text-align: center; margin: 0 0 7mm; }
.tb h1 { color: ${RED}; font-size: 17pt; font-weight: 700; letter-spacing: .05em; text-transform: uppercase; line-height: 1.2; margin: 0 0 2.5mm; }
.tb .sub { color: ${RED}; font-size: 13.5pt; font-weight: 700; margin: 0 0 1.5mm; line-height: 1.25; }
.tb .meta { font-style: italic; font-size: 11pt; color: #333; margin: 0; }
h2, h3, h4 { color: ${RED}; text-align: center; break-after: avoid; page-break-after: avoid; line-height: 1.22; }
h2 { font-size: 14pt; font-weight: 700; margin: 7mm 0 2.5mm; }
h2.h1 { font-size: 14.5pt; text-transform: uppercase; letter-spacing: .04em; margin-top: 2mm; }
h3 { font-size: 13pt; font-weight: 700; margin: 5mm 0 2mm; }
h3 .rf { font-weight: 400; font-style: italic; font-size: .85em; }
h4 { font-size: 12pt; font-weight: 600; font-style: italic; margin: 3.5mm 0 1.2mm; }
.tone { color: ${RED}; text-align: center; font-weight: 700; font-variant-caps: small-caps; letter-spacing: .04em; margin: 3mm 0 .8mm; break-after: avoid; page-break-after: avoid; }
.pros, .sub, .rubh { color: ${RED}; text-align: center; font-style: italic; margin: 0 0 1.5mm; break-after: avoid; page-break-after: avoid; }
.sub, .rubh { margin-top: 2.5mm; }
.rubh { font-size: 11pt; }
.prokh { color: ${RED}; text-align: center; font-weight: 700; font-variant-caps: small-caps; letter-spacing: .03em; margin: 3mm 0 1mm; break-after: avoid; page-break-after: avoid; }
.prok { text-align: center; font-weight: 600; font-style: italic; margin: 1mm 0; }
.hy, .pa, .rd, .role { text-align: justify; text-align-last: left; margin: 0 0 1.8mm; orphans: 3; widows: 3; }
.hy, .pa { text-indent: 7mm; }
.rd { font-size: 12pt; }
.ini { color: ${RED}; font-weight: 700; font-size: 1.2em; line-height: 1; }
.vl { display: block; text-indent: 0; }
.hy .vl:first-child, .pa .vl:first-child { text-indent: 7mm; }
.vl + .vl { margin-top: 1mm; }
.pa.v5 { text-indent: 0; margin: 0 0 1mm; } .pr.v5 { margin-bottom: .5mm; } .pr.v5 .pa.v5 { text-indent: 0; margin: 0; }
.vlab { color: ${RED}; font-style: italic; font-weight: 600; }
.vs { font-style: italic; text-align: left; margin: 1mm 0 1.5mm 7mm; }
.vs b { color: ${RED}; font-weight: 600; }
.dox { text-align: center; font-style: italic; margin: 1.5mm 0 2mm; break-after: avoid; page-break-after: avoid; }
.rub { color: ${RED}; font-style: italic; font-size: 11pt; margin: 1.5mm 0 2mm; }
.ref { color: ${RED}; font-style: italic; text-align: center; margin: 1.5mm 0 2mm; }
.ref b { font-weight: 600; }
.role .who { color: ${RED}; font-weight: 700; font-variant-caps: small-caps; letter-spacing: .03em; }
.st, sup { color: ${RED}; }
sup { font-size: .62em; }
.pr { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: 7mm; margin: 0 0 1.8mm; }
.pr > div { min-width: 0; overflow-wrap: break-word; }
.pr .pg { position: relative; }
.pr .pg::after { content: ""; position: absolute; top: .3em; bottom: .3em; right: -3.5mm; border-right: .4pt solid #c9a5a3; }
.pr p { margin-bottom: 0; text-align: left; text-align-last: auto; font-size: 11.5pt; }
.pr .hy, .pr .pa { text-indent: 4mm; }
.pr .vs { margin-left: 3mm; }
.pr .dox { text-align: center; }
[lang="el"] { font-family: "EB Garamond", "GFS Didot", "Noto Serif", "Gentium Plus", "Palatino Linotype", "Times New Roman", serif; }
`;
  }

  // «data» e greqishtes: dita e shërbesës, ose librat «kl-…» të faqes (Këndi i Lutjes)
  const elIso = () => { const k = document.querySelector(".klt"), s = !document.querySelector(".sun-body .verses") && k && (k.closest("[data-el-iso]") || k.querySelector("[data-el-iso]")); return s ? s.dataset.elIso : /^#\/sherbesa-dites\/\d{4}-\d{2}-\d{2}/.test(location.hash) ? meta().iso : ""; };
  // titulli, data dhe emri i skedarit nga faqja e shërbesës
  function meta() {
    const m = /#\/sherbesa-dites\/(\d{4})-(\d{2})-(\d{2})(?:\/(\w+))?/.exec(location.hash) || [];
    const iso = m[1] ? `${m[1]}-${m[2]}-${m[3]}` : new Date().toISOString().slice(0, 10);
    const [y, mo, d] = iso.split("-").map(Number);
    const seg = document.querySelector('.sun-seg .seg-a[aria-checked="true"]');
    const tab = m[4] || "";
    let svc = tx(seg) || "Shërbesa";
    if (tab === "lit" || /^Liturgjia$/.test(svc)) svc = "Liturgjia Hyjnore";
    const hero = document.querySelector(".sun-hero");
    // Këndi i Lutjes (Liturgjitë): pa datë dhe pa tingull, emri i shërbesës nga lista
    if (!document.querySelector(".sun-body .verses") && document.querySelector(".klt")) {
      const t = tx(document.querySelector(".kl-i.on span")) || "Liturgjia Hyjnore";
      const fk = (x) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
      return { iso: "", tab: "", svc: t, sub: "", tone: "", date: "", name: fk(t) };
    }
    const sub = tab === "mbr" ? tx(hero && hero.querySelector(".sun-eve")) : tx(hero && hero.querySelector("h2"));
    const tone = tab === "mbr" ? "" : tx(hero && hero.querySelector(".sun-tone b"));
    const date = `${d} ${MUAJ[mo - 1]} ${y}`;
    const fold = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    return { iso, tab, svc, sub, tone, date, name: `Sherbesa-${fold(svc)}-${iso}` };
  }

  // opt.lang: "sq" (parazgjedhja) · "el" (të çiftuarit në greqisht) · "par" (greqisht majtas, shqip djathtas); opt.par i vjetër = "par"
  function build(mode, opt) {
    const lang = window.FSEl && opt ? (opt.par ? "par" : opt.lang === "el" || opt.lang === "par" ? opt.lang : "sq") : "sq";
    const par = lang !== "sq";
    const root = document.querySelector(".sun-body .verses") || document.querySelector(".klt");
    if (!root) return null;
    const M = meta(), hymns = mode === "hymns";
    // «E plotë»: me kanonin (si shërbesa e plotë); «Vetëm himnet»: ajo që është zgjedhur në ekran (Kanoni / Zbritësoret)
    const kzOn = root.querySelector(".sd-kz-part[data-kz]:not([hidden])");
    if (window.FSEl && window.FSEl.plain) window.FSEl.plain();
    let B;
    try { B = collect(root, hymns ? (kzOn ? kzOn.dataset.kz : "zb") : "kanon", par); }
    finally { if (window.FSEl) window.FSEl.refresh(); }
    let title = M.svc;
    const h1 = B.findIndex((b) => b.k === "h1");
    if (h1 >= 0 && h1 < 3) { title = plain(B[h1].h); B.splice(h1, 1); }
    if (hymns) B = hymnsOnly(B);
    const run = `${M.svc}${hymns ? " · Himnet" : ""}${lang === "par" ? " · Ελληνικά–Shqip" : lang === "el" ? " · Ελληνικά" : ""}${M.date ? " — " + M.date : ""}`;
    const metaLine = [M.date, M.tone].filter(Boolean).join(" · ");
    const html = `<!DOCTYPE html>
<html lang="sq"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(M.name)}</title>
<base href="${esc(new URL(".", document.baseURI).href)}">
<link rel="stylesheet" href="css/fontet.css">
<style>${css(run)}</style></head>
<body><div class="sheet">
<header class="tb"><h1>${esc(title)}</h1>${M.sub ? `<p class="sub">${esc(M.sub)}</p>` : ""}${metaLine ? `<p class="meta">${esc(metaLine)}</p>` : ""}</header>
<main lang="sq">
${render(B, hymns, lang === "sq" ? "" : lang)}
</main></div></body></html>`;
    return { html, name: M.name + (lang === "par" ? "-paralel" : lang === "el" ? "-greqisht" : ""), title, blocks: B.length, paired: par ? B.filter((b) => b.el).length : 0 };
  }

  // shfletuesi: dritare më vete me faqen e faqosur dhe dialogu i printimit («Ruaj si PDF»)
  function openBrowser(doc) {
    const w = window.open("", "_blank");
    if (!w) return false;
    const auto = `<script>addEventListener("load",function(){var go=function(){setTimeout(function(){focus();print();},250)};(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(go,go);});<\/script>`;
    w.document.open();
    w.document.write(doc.html.replace("</body>", auto + "</body>"));
    w.document.close();
    return true;
  }

  let sheet = null;
  function close() { if (sheet) { sheet.remove(); sheet = null; if (window.FSEl) window.FSEl.refresh(); } }
  // pdf: shtegu i PDF-së së shërbesës (nëse ka); pa të merret nga butoni «Shkarko PDF» i faqes
  function open(pdf) {
    close();
    if (typeof pdf !== "string") { const t = document.querySelector("[data-a4][data-pdf]"); pdf = t ? t.dataset.pdf : ""; }
    const ic = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
    sheet = document.createElement("div");
    sheet.className = "sheet a4-sheet";
    sheet.innerHTML = `<div class="sheet-card a4-card" role="dialog" aria-modal="true" aria-labelledby="a4T">
      <h2 id="a4T">Shkarko PDF</h2>
      ${window.FSEl && elIso() ? `<div class="a4-lang" role="radiogroup" aria-label="Gjuha e PDF-së"><button type="button" role="radio" data-lang="sq" aria-checked="true">Shqip</button><button type="button" role="radio" data-lang="el" aria-checked="false" lang="el">Ελληνικά</button><button type="button" role="radio" data-lang="par" aria-checked="false">Paralel</button></div>` : ""}
      <button class="btn primary a4-go" type="button" data-mode="full">${ic("cross")}<span>E plotë<small>A4 · me pjesët e priftit dhe dhjakut</small></span></button>
      <button class="btn a4-go" type="button" data-mode="hymns">${ic("music")}<span>Vetëm himnet<small>A4 · pa litanitë, rolet dhe rubrikat</small></span></button>
      ${pdf ? `<button class="btn a4-go a4-orig sd-pdf" type="button" data-sd-pdf="${esc(pdf)}">${ic("download")}<span>PDF-ja e shërbesës<small>faqosja origjinale e plotë</small></span></button>` : ""}
      <p class="a4-msg" hidden></p>
      <button class="btn a4-x" type="button">Anulo</button>
    </div>`;
    document.body.appendChild(sheet);
    const msg = (t) => { const p = sheet && sheet.querySelector(".a4-msg"); if (p) { p.textContent = t; p.hidden = !t; } };
    sheet.addEventListener("click", (e) => {
      if (e.target === sheet || e.target.closest(".a4-x")) { close(); return; }
      const lb = e.target.closest(".a4-lang [data-lang]");
      if (lb) { sheet.querySelectorAll(".a4-lang [data-lang]").forEach((x) => x.setAttribute("aria-checked", String(x === lb))); return; }
      const b = e.target.closest(".a4-go");
      if (!b || sheet.dataset.busy) return;
      // PDF-ja e shërbesës: e shkarkon dëgjuesi «.sd-pdf[data-sd-pdf]» i app.js; fleta mbyllet pas tij
      if (b.classList.contains("a4-orig")) { setTimeout(close, 0); return; }
      const lc = sheet.querySelector('.a4-lang [aria-checked="true"]'), lang = lc ? lc.dataset.lang : "sq";
      if (lang !== "sq") {
        // greqishtja ngarkohet njëherë, pastaj e njëjta rrugë
        sheet.dataset.busy = "1"; msg("Po ngarkohet greqishtja…");
        window.FSEl.data(elIso()).then(() => { if (!sheet) return; delete sheet.dataset.busy; msg(""); go(b, lang); }, () => { if (sheet) { delete sheet.dataset.busy; msg("Greqishtja nuk u ngarkua"); } });
        return;
      }
      go(b, "sq");
    });
    function go(b, lang) {
      const doc = build(b.dataset.mode, { lang });
      if (!doc) { msg("Shërbesa nuk u gjet"); return; }
      const A = window.FSAndroid;
      if (A && A.savePdfHtml) {
        sheet.dataset.busy = "1";
        b.classList.add("busy");
        msg("Po përgatitet PDF-ja…");
        const done = () => { window.__pdfDone = null; close(); };
        window.__pdfDone = done;
        setTimeout(() => { if (window.__pdfDone === done) done(); }, 90000);
        A.savePdfHtml(doc.html, doc.name);
      } else if (A) msg("Përditëso aplikacionin për PDF-në");
      else if (openBrowser(doc)) close();
      else msg("Lejo dritaret e reja (pop-up) për këtë faqe");
    }
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-a4]");
    if (!b) return;
    e.preventDefault();
    open(b.dataset.pdf || "");
  });

  window.A4 = { build, open, close };
})();
