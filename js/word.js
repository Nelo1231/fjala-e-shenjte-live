/* Fjala e Shenjtë — leximi i një dokumenti Word (.docx) ose teksti (.txt) në librin e aplikacionit.
   Pa asnjë bibliotekë: .docx është një ZIP me XML; zbërthehet me DecompressionStream të shfletuesit.
   Dalja: { title, sections: [{ title, items: [{ title, blocks }] }], stats, warn }
   Blloqet: { t: "h", x } për nëntitujt; { t: "ap", x, r?, al?, li?, q? } për paragrafët (r = [[tekst, "bi u"]]);
   { t: "rb", x } për rubrikat e himneve (Tropari, Kondaki, Tingulli 4, Lavdi Atit…); { t: "vg", x } për rreshtat «Varg: …». */
(function (root) {
  "use strict";
  const TD = new TextDecoder("utf-8");

  // ---------- ZIP ----------
  async function inflate(bytes) {
    if (typeof DecompressionStream === "undefined") throw new Error("Ky telefon s'e hap dot .docx (përditëso WebView/Chrome)");
    const st = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(st).arrayBuffer());
  }
  async function unzip(buf, want) {
    const u8 = new Uint8Array(buf), dv = new DataView(buf);
    let e = -1;
    for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error("Skedari nuk është .docx");
    const n = dv.getUint16(e + 10, true);
    let p = dv.getUint32(e + 16, true);
    const out = {};
    for (let k = 0; k < n; k++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
      const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      const name = TD.decode(u8.subarray(p + 46, p + 46 + nl));
      p += 46 + nl + xl + cl;
      if (!want.test(name)) continue;
      const ln = dv.getUint16(off + 26, true), lx = dv.getUint16(off + 28, true), s = off + 30 + ln + lx;
      const raw = u8.subarray(s, s + csize);
      out[name] = method === 0 ? raw.slice() : method === 8 ? await inflate(raw) : null;
    }
    return out;
  }

  // ---------- XML i Word-it ----------
  const ch = (el) => Array.from(el ? el.childNodes : []).filter((x) => x.nodeType === 1);
  const one = (el, name) => ch(el).find((x) => x.nodeName === name) || null;
  const val = (el) => (el && (el.getAttribute("w:val") || "")) || "";
  const on = (el) => !!el && !/^(0|false|none)$/i.test(val(el));
  function readStyles(xml) {
    const S = {};
    if (!xml) return S;
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    Array.from(doc.getElementsByTagName("w:style")).forEach((st) => {
      const id = st.getAttribute("w:styleId"); if (!id) return;
      const pPr = one(st, "w:pPr"), rPr = one(st, "w:rPr");
      S[id] = { name: val(one(st, "w:name")), based: val(one(st, "w:basedOn")), outline: pPr && one(pPr, "w:outlineLvl") ? +val(one(pPr, "w:outlineLvl")) : null,
        jc: pPr ? val(one(pPr, "w:jc")) : "", num: !!(pPr && one(pPr, "w:numPr")), b: rPr ? on(one(rPr, "w:b")) : false, i: rPr ? on(one(rPr, "w:i")) : false };
    });
    return S;
  }
  // niveli i titullit sipas stilit: 0 = titulli i librit, 1.. = Titulli 1, 2…; null = paragraf
  function styleLevel(S, id, depth) {
    const st = S[id]; if (!st || (depth || 0) > 6) return null;
    const n = (st.name || id).toLowerCase();
    if (/^(title|titull[i]?|titulli i librit)$/.test(n)) return 0;
    if (/subtitle|nëntitull|nentitull/.test(n)) return null;
    const m = /(?:heading|titull[i]?|kreu|kapitull)\s*(\d)/.exec(n);
    if (m) return +m[1];
    if (st.outline != null && st.outline < 9) return st.outline + 1;
    return st.based ? styleLevel(S, st.based, (depth || 0) + 1) : null;
  }
  function styleQuote(S, id) { const st = S[id]; return !!st && /quote|citat/i.test(st.name || id); }
  // lista edhe kur numërimi vjen nga stili («List Bullet», «Listë me pika»…)
  function styleList(S, id, depth) {
    const st = S[id]; if (!st || (depth || 0) > 6) return false;
    if (st.num || /^list (bullet|number)|^listë|^liste/i.test(st.name || "")) return true;
    return st.based ? styleList(S, st.based, (depth || 0) + 1) : false;
  }

  function paraOf(p, S, ctx) {
    const pPr = one(p, "w:pPr");
    const sid = pPr ? val(one(pPr, "w:pStyle")) : "";
    const st = S[sid] || {};
    const runs = [];
    const walk = (el, inh) => {
      ch(el).forEach((c) => {
        const nm = c.nodeName;
        if (nm === "w:pPr" || nm === "w:rPr" || nm === "w:del" || nm === "w:moveFrom" || nm === "mc:Fallback" || nm === "w:instrText" || nm === "w:footnoteReference" || nm === "w:endnoteReference") return;
        if (nm === "w:drawing" || nm === "w:pict" || nm === "w:object") { ctx.img++; return; }
        if (nm === "w:r") {
          const rPr = one(c, "w:rPr");
          const f = { b: rPr && one(rPr, "w:b") ? on(one(rPr, "w:b")) : inh.b, i: rPr && one(rPr, "w:i") ? on(one(rPr, "w:i")) : inh.i, u: rPr ? on(one(rPr, "w:u")) : false };
          let t = "";
          ch(c).forEach((x) => {
            if (x.nodeName === "w:t") t += x.textContent;
            else if (x.nodeName === "w:tab") t += " ";
            else if (x.nodeName === "w:br" || x.nodeName === "w:cr") t += "\n";
            else if (x.nodeName === "w:noBreakHyphen") t += "-";
            else if (x.nodeName === "w:softHyphen") t += "";
            else if (x.nodeName === "w:drawing" || x.nodeName === "w:pict") ctx.img++;
            else if (x.nodeName === "mc:AlternateContent") walk(x, f);
          });
          if (t) runs.push([t, (f.b ? "b" : "") + (f.i ? "i" : "") + (f.u ? "u" : "")]);
          return;
        }
        walk(c, inh);
      });
    };
    walk(p, { b: !!st.b, i: !!st.i });
    // bashko pjesët e njëpasnjëshme me të njëjtin format
    const r = [];
    runs.forEach(([t, f]) => { const l = r[r.length - 1]; if (l && l[1] === f) l[0] += t; else r.push([t, f]); });
    const x = r.map((z) => z[0]).join("").replace(/[  ]{2,}/g, " ").replace(/ *\n */g, "\n").trim();
    if (!x) return null;
    const jc = (pPr && val(one(pPr, "w:jc"))) || st.jc || "";
    const lvlP = pPr && one(pPr, "w:outlineLvl") ? +val(one(pPr, "w:outlineLvl")) + 1 : null;
    const lvl = lvlP != null && lvlP < 10 ? lvlP : styleLevel(S, sid);
    const allB = r.every((z) => !z[0].trim() || /b/.test(z[1])), anyF = r.some((z) => z[1]);
    return { x, r: anyF ? r : null, lvl, al: jc === "center" ? "c" : jc === "right" || jc === "end" ? "r" : "", li: !!(pPr && one(pPr, "w:numPr")) || styleList(S, sid), q: styleQuote(S, sid), allB };
  }
  function bodyParas(body, S, ctx) {
    const out = [];
    ch(body).forEach((el) => {
      if (el.nodeName === "w:p") { const p = paraOf(el, S, ctx); if (p) out.push(p); }
      else if (el.nodeName === "w:tbl") {
        ch(el).filter((x) => x.nodeName === "w:tr").forEach((tr) => {
          const cells = ch(tr).filter((x) => x.nodeName === "w:tc").map((tc) => ch(tc).filter((x) => x.nodeName === "w:p").map((p) => paraOf(p, S, ctx)).filter(Boolean).map((p) => p.x).join(" ")).filter(Boolean);
          if (cells.length) out.push({ x: cells.join("  ·  "), r: null, lvl: null, al: "", li: false, q: false, allB: false });
        });
      } else if (el.nodeName === "w:sdt") { const c = one(el, "w:sdtContent"); if (c) out.push(...bodyParas(c, S, ctx)); }
    });
    return out;
  }

  // ---------- Himnet: rubrikat dhe vargjet ----------
  // Rreshti i shkurtër më vete që është rubrikë liturgjike (me/pa ë, ç; çdo shkronjë e madhe/e vogël; pikësim në fund).
  // Teksti nuk ndryshohet kurrë: vetëm shënohet lloji i bllokut.
  const rbNorm = (x) => x.toLowerCase().replace(/ë/g, "e").replace(/ç/g, "c").replace(/\s+/g, " ").trim();
  const RB_ORD = "(?:\\d{1,2}|[ivx]{1,4}|i pare|i dyte|i trete|i katert|i peste|i gjashte|i shtate|i tete|pare|dyte|trete|katert|peste|gjashte|shtate|tete)";
  const RB_TING = "ting(?:ulli|ull)?\\.?\\s+(?:i\\s+)?" + RB_ORD + "(?:\\s+(?:plagal|plagjal))?";
  const RB_NAMES = "tropari|troparet|kondaki|kondaket|ikosi|ikosat|stihira|stihirat|irmosi|irmosat|kanoni|teotokioni|teotokiat|kryqhyjlindesorja|hyjlindesorja|perleshorja|perleshoret|doksologjia|dhoksologjia|apolitiki|prokimeni|aliluia|madherimi|madherimet";
  const RB_KW = "(?:" + RB_NAMES + "|pasvargje|paravarg|paravargu|varg|vargu|stih|stihu)";
  const RB_RX = [
    new RegExp("^" + RB_KW + "(?:\\s+\\d{1,2})?\\s*[:.;,\\-–—]*$"),                                       // Tropari · Kondaki 2 · Varg:
    new RegExp("^" + RB_KW + "(?:\\s+\\d{1,2})?\\s*[:.;,\\-–—]*\\s*" + RB_TING + "\\s*[:.;,]*$"),         // Tropari, Tingulli 4
    new RegExp("^" + RB_TING + "\\s*[:.;,\\-–—]*$"),                                                      // Tingulli 4
    /^(?:oda|ode|kenga|kendi)\s+(?:e\s+|i\s+)?\d{1,2}\s*[:.;,\-–—]*$/,                                    // Oda 3 · Kënga 5
    /^(?:lavdi atit|edhe tani)\b.{0,50}$/,                                                               // Lavdi Atit… · Edhe tani…
  ];
  const HYMN_RX = new RegExp("^(?:" + RB_NAMES + ")\\b");
  const isRubric = (p) => p.lvl == null && !p.li && !p.q && p.x.length <= 60 && !/\n/.test(p.x) && RB_RX.some((r) => r.test(rbNorm(p.x)));
  const isVerse = (p) => p.lvl == null && !p.li && !p.q && /^(?:varg|vargu|stih|stihu)\s*\d{0,2}\s*:\s*\S/.test(rbNorm(p.x));

  // ---------- Ndërtimi i librit ----------
  function build(paras, fallbackTitle, ctx) {
    let title = "";
    paras.forEach((p) => { if (isRubric(p)) p.rb = true; else if (isVerse(p)) p.vg = true; });
    // pa stile titujsh: rreshtat e shkurtër krejt me shkronja të trasha (pa pikë në fund) janë tituj
    if (!paras.some((p) => p.lvl != null && p.lvl > 0)) {
      paras.forEach((p) => {
        if (p.lvl == null && !p.rb && !p.vg && p.allB && p.x.length <= 90 && !/[.,;:]$/.test(p.x) && !p.li)
          p.lvl = p.al === "c" && p.x === p.x.toUpperCase() ? 1 : 2;
      });
    }
    const first = paras.find((p) => p.lvl === 0);
    if (first) { title = first.x.replace(/\s+/g, " "); first.skip = true; }
    paras.filter((p) => p.lvl === 0 && !p.skip).forEach((p) => { p.lvl = 1; });
    const L = [...new Set(paras.filter((p) => !p.skip && p.lvl != null && p.lvl > 0).map((p) => p.lvl))].sort((a, b) => a - b);
    const secL = L.length >= 2 ? L[0] : null, itL = L.length >= 2 ? L[1] : L.length ? L[0] : null;
    const block = (p) => (p.rb ? { t: "rb", x: p.x } : p.vg ? { t: "vg", x: p.x } : p.lvl != null && p.lvl > (itL || 0) ? { t: "h", x: p.x.replace(/\s+/g, " ") }
      : Object.assign({ t: "ap", x: p.x }, p.r ? { r: p.r } : {}, p.al ? { al: p.al } : {}, p.li ? { li: 1 } : {}, p.q ? { q: 1 } : {}));
    title = title || fallbackTitle;
    const sections = [];
    let sec = null, it = null;
    const newSec = (t) => { sec = { title: t, items: [] }; sections.push(sec); it = null; };
    const newIt = (t) => { if (!sec) newSec(title); it = { title: t, blocks: [] }; sec.items.push(it); };
    paras.forEach((p) => {
      if (p.skip) return;
      if (secL != null && p.lvl === secL) { newSec(p.x.replace(/\s+/g, " ")); return; }
      if (itL != null && p.lvl === itL) { newIt(p.x.replace(/\s+/g, " ")); return; }
      if (!it) newIt(sec && sec.items.length === 0 && secL != null ? sec.title : itL != null ? "Hyrje" : title);
      it.blocks.push(block(p));
    });
    // pjesët pa tekst (p.sh. një titull pjese pa kapituj poshtë) hiqen
    sections.forEach((s) => { s.items = s.items.filter((x) => x.blocks.length || s.items.length === 1); });
    let out = sections.filter((s) => s.items.length);
    // një dokument i gjatë pa asnjë titull: ndahet në pjesë të lexueshme
    if (itL == null && out.length === 1 && out[0].items.length === 1 && out[0].items[0].blocks.length > 80) {
      const B = out[0].items[0].blocks, items = [];
      for (let k = 0; k < B.length; k += 60) items.push({ title: `Pjesa ${items.length + 1}`, blocks: B.slice(k, k + 60) });
      out = [{ title, items }];
    }
    const hymns = paras.filter((p) => p.rb && HYMN_RX.test(rbNorm(p.x))).length;
    const nBlocks = out.reduce((n, s) => n + s.items.reduce((m, x) => m + x.blocks.length, 0), 0);
    const warn = [];
    if (ctx.img) warn.push(`${ctx.img} foto brenda dokumentit nuk përfshihen (vetëm teksti).`);
    return { title, sections: out, stats: { sections: out.length, items: out.reduce((n, s) => n + s.items.length, 0), blocks: nBlocks, hymns }, warn };
  }

  async function parseDocx(buf, name) {
    const files = await unzip(buf, /^word\/(document|styles)\.xml$/);
    if (!files["word/document.xml"]) throw new Error("Dokumenti Word nuk u lexua");
    const S = readStyles(files["word/styles.xml"] ? TD.decode(files["word/styles.xml"]) : "");
    const doc = new DOMParser().parseFromString(TD.decode(files["word/document.xml"]), "application/xml");
    const body = doc.getElementsByTagName("w:body")[0];
    if (!body) throw new Error("Dokumenti Word është bosh");
    const ctx = { img: 0 };
    return build(bodyParas(body, S, ctx), name, ctx);
  }
  // teksti i ngjitur: «# Kapitull», «## Nëntitull», «- pikë», «> citim»; paragrafët ndahen me rresht bosh
  // (po s'ka asnjë rresht bosh, si kur kopjohet nga Word-i, çdo rresht është paragraf)
  function parseText(text, name) {
    const src = String(text || "").replace(/\r\n?/g, "\n"), blank = /\n[ \t]*\n/.test(src.trim());
    const P = (x, o) => Object.assign({ x, r: null, lvl: null, al: "", li: false, q: false, allB: false }, o || {});
    const paras = []; let buf = [];
    const flush = () => { if (buf.length) { paras.push(P(buf.join("\n"))); buf = []; } };
    src.split("\n").forEach((raw) => {
      const l = raw.trim();
      if (!l) { flush(); return; }
      let m = /^(#{1,3})\s+(.+)$/.exec(l);
      if (m) { flush(); paras.push(P(m[2].trim(), { lvl: m[1].length })); return; }
      m = /^[-•*]\s+(.+)$/.exec(l);
      if (m) { flush(); paras.push(P(m[1], { li: true })); return; }
      m = /^>\s?(.+)$/.exec(l);
      if (m) { flush(); paras.push(P(m[1], { q: true })); return; }
      buf.push(l);
      if (!blank) flush();
    });
    flush();
    return build(paras, name, { img: 0 });
  }
  async function parse(file) {
    const name = String(file.name || "Dokument").replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
    if (/\.docx$/i.test(file.name)) return parseDocx(await file.arrayBuffer(), name);
    if (/\.(txt|md)$/i.test(file.name)) return parseText(await file.text(), name);
    if (/\.doc$/i.test(file.name)) throw new Error("Ky është .doc i vjetër: në Word zgjidh «Ruaj si» → .docx");
    throw new Error("Zgjidh një dokument .docx ose .txt");
  }
  root.FSWord = { parse, parseText };
})(typeof window !== "undefined" ? window : globalThis);
