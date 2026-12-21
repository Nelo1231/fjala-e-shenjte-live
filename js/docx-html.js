/* docx-html.js — Shndërron një skedar Word (.docx) në HTML të pastër, duke ruajtur faqosjen e autorit.
 * Pa librari: ZIP-i lexohet vetë, entry-t zbërthehen me DecompressionStream("deflate-raw").
 * API:
 *   FSDocx.toHtml(arrayBuffer) → Promise<{ html, parts:[{title, anchor}], warnings:[], images:[{name, type, bytes, w, h, art}] }>  (art: 1 grafikë pa sfond → class="dx-art", 2 bojë e zezë → "dx-art dx-ink")
 *     imazhet (w:drawing / v:imagedata → word/media/*) dalin në vendin e tyre si <img data-dx="emri" width height>;
 *     paragrafi vetëm me imazh në qendër → <figure class="pat-inline-art"> (me <figcaption> kur paragrafi pas tij është «Caption»).
 *     EMF/WMF dhe SVG hiqen me paralajmërim; imazhet e mëdha (>400 KB ose >1600 px) zvogëlohen në WebP.
 *     ruan: rreshtimin (w:jc), titujt (h1–h4, id p-N për h1–h3), b/i/u, ngjyrat (jo të zezën),
 *     madhësinë relative (dx-s1/2/3, dx-sm), <br>, ndarjet e faqeve (<hr class="dx-pg">), listat e thjeshta.
 *   FSDocx.sanitize(html) → string  — lë vetëm p, br, b, strong, i, em, u, span, h1–h4, hr, img, figure, figcaption
 *     dhe atributet style (color:#hex, text-align), class (dx-*; pat-inline-art te figure), id (p-N);
 *     img vetëm me src relative të aplikacionit (sherbesat/ | libra/ | img/ … .webp/.png/.jpg/.gif) ose data-dx, + alt, width, height.
 */
(function (root) {
  "use strict";
  var W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  var RNS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

  /* ---------- ZIP ---------- */
  function u16(d, o) { return d[o] | (d[o + 1] << 8); }
  function u32(d, o) { return (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0; }
  function readZip(buf) {
    var d = new Uint8Array(buf), e = -1;
    for (var i = d.length - 22; i >= Math.max(0, d.length - 65557); i--) if (u32(d, i) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error("Skedari nuk është .docx (ZIP) i vlefshëm");
    var n = u16(d, e + 10), p = u32(d, e + 16), out = {};
    for (var k = 0; k < n; k++) {
      if (u32(d, p) !== 0x02014b50) break;
      var meth = u16(d, p + 10), cs = u32(d, p + 20), nl = u16(d, p + 28), xl = u16(d, p + 30), cl = u16(d, p + 32), lo = u32(d, p + 42);
      var name = new TextDecoder().decode(d.subarray(p + 46, p + 46 + nl));
      var ds = lo + 30 + u16(d, lo + 26) + u16(d, lo + 28);
      out[name] = { m: meth, data: d.subarray(ds, ds + cs) };
      p += 46 + nl + xl + cl;
    }
    return out;
  }
  function entryText(zip, name) {
    var en = zip[name];
    if (!en) return Promise.resolve(null);
    if (en.m === 0) return Promise.resolve(new TextDecoder().decode(en.data));
    if (en.m !== 8) return Promise.reject(new Error("Metodë kompresimi e panjohur: " + en.m));
    var s = new Blob([en.data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Response(s).text();
  }
  function entryBytes(zip, name) {
    var en = zip[name];
    if (!en) return Promise.resolve(null);
    if (en.m === 0) return Promise.resolve(en.data.slice());
    if (en.m !== 8) return Promise.resolve(null);
    var s = new Blob([en.data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Response(s).arrayBuffer().then(function (b) { return new Uint8Array(b); });
  }

  /* ---------- Imazhet ---------- */
  var IMG_MAX_PX = 1600, IMG_MAX_B = 400 * 1024;
  var EXT = { "image/png": "png", "image/jpeg": "jpg", "image/gif": "gif", "image/webp": "webp" };
  function sniff(b) {
    if (!b || b.length < 12) return "";
    if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
    if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return "image/gif";
    if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
    if ((b[0] === 0x01 && b[1] === 0 && b[2] === 0 && b[3] === 0 && b.length > 44 && b[41] === 0x45 && b[42] === 0x4d && b[43] === 0x46) ||
      (b[0] === 0xd7 && b[1] === 0xcd && b[2] === 0xc6 && b[3] === 0x9a) || (b[0] === 0x01 && b[1] === 0 && b[2] === 0x09 && b[3] === 0)) return "emf";
    var head = ""; for (var i = 0; i < Math.min(b.length, 256); i++) head += String.fromCharCode(b[i]);
    if (/<svg|<\?xml/i.test(head)) return "svg";
    return "";
  }
  function canvasBlob(cv, type, q) {
    if (cv.convertToBlob) return cv.convertToBlob({ type: type, quality: q }).catch(function () { return null; });
    return new Promise(function (res) { cv.toBlob(res, type, q); });
  }
  /* zvogëlimi në shfletues: >1600 px ose >400 KB → WebP 0.85 (ose JPEG me sfond të bardhë kur WebP nuk kodohet) */
  function shrink(bytes, type) {
    if (typeof createImageBitmap !== "function") return Promise.resolve({ bytes: bytes, type: type, w: 0, h: 0 });
    return createImageBitmap(new Blob([bytes], { type: type })).then(function (bm) {
      var w = bm.width, h = bm.height, k = Math.min(1, IMG_MAX_PX / Math.max(w, h, 1));
      if (k === 1 && bytes.length <= IMG_MAX_B) { if (bm.close) bm.close(); return { bytes: bytes, type: type, w: w, h: h }; }
      var cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
      var cv = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(cw, ch) : (function () { var c = document.createElement("canvas"); c.width = cw; c.height = ch; return c; })();
      var cx = cv.getContext("2d"); cx.drawImage(bm, 0, 0, cw, ch); if (bm.close) bm.close();
      return canvasBlob(cv, "image/webp", 0.85).then(function (bl) {
        if (bl && bl.type === "image/webp") return bl;
        cx.globalCompositeOperation = "destination-over"; cx.fillStyle = "#fff"; cx.fillRect(0, 0, cw, ch);
        return canvasBlob(cv, "image/jpeg", 0.85);
      }).then(function (bl) {
        if (!bl || !EXT[bl.type] || (k === 1 && bl.size >= bytes.length)) return { bytes: bytes, type: type, w: w, h: h };
        return bl.arrayBuffer().then(function (ab) { return { bytes: new Uint8Array(ab), type: bl.type, w: cw, h: ch, small: 1 }; });
      });
    }).catch(function () { return { bytes: bytes, type: type, w: 0, h: 0 }; });
  }
  /* grafikat e pastra (zbukurime, linja, gërma nisëse): sfondi i njëtrajtshëm që prek skajet hiqet (alfa 0, skaje të buta),
     ngjyrat e bojës mbeten; fotot (shumë ngjyra/gradientë) nuk preken. → { bytes, type, w, h, art:1, ink:1 (bojë e zezë), k } ose null */
  function artify(bytes, type) {
    if (typeof createImageBitmap !== "function" || type === "image/gif") return Promise.resolve(null);
    return createImageBitmap(new Blob([bytes], { type: type })).then(function (bm) {
      var w = bm.width, h = bm.height;
      if (w < 16 || h < 16 || w * h > 1700 * 1700) { if (bm.close) bm.close(); return null; }
      var cv = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(w, h) : (function () { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; })();
      var cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(bm, 0, 0); if (bm.close) bm.close();
      var id = cx.getImageData(0, 0, w, h), d = id.data, N = w * h, i, x, y;
      /* ngjyra e sfondit: më e shpeshta në skaje (6 bit për kanal); duhet ≥ 70% e skajeve */
      var H = {}, nb = 0, best = -1, bk = 0, tr = 0;
      function key(q) { return (d[q] >> 2) << 12 | (d[q + 1] >> 2) << 6 | (d[q + 2] >> 2); }
      function bump(p) { p *= 4; nb++; if (d[p + 3] < 16) { tr++; return; } var k = key(p); H[k] = (H[k] || 0) + 1; if (H[k] > best) { best = H[k]; bk = k; } }
      for (x = 0; x < w; x++) { bump(x); bump((h - 1) * w + x); }
      for (y = 1; y < h - 1; y++) { bump(y * w); bump(y * w + w - 1); }
      if (tr > nb * 0.7 || best < nb * 0.7) return null;   // tashmë e tejdukshme, ose sfond jo i njëtrajtshëm
      var br = 0, bg = 0, bb = 0, bn = 0;
      for (i = 0; i < N; i++) { var q = i * 4; if (d[q + 3] > 200 && key(q) === bk) { br += d[q]; bg += d[q + 1]; bb += d[q + 2]; bn++; } }
      br /= bn; bg /= bn; bb /= bn;
      var LO = 14, HI = 150, S = N > 400000 ? 3 : 1;
      function dist(q) { return Math.max(Math.abs(d[q] - br), Math.abs(d[q + 1] - bg), Math.abs(d[q + 2] - bb)); }
      /* foto apo grafikë: shumica e pikave janë sfond dhe boja (larg sfondit) ka pak ngjyra */
      var CH = {}, ink = 0, dark = 0, near = 0, tot = 0;
      for (i = 0; i < N; i += S) {
        var q2 = i * 4, ds = dist(q2); tot++;
        if (ds < LO) { near++; continue; }
        if (ds < HI) continue;
        ink++; var k2 = (d[q2] >> 5) << 6 | (d[q2 + 1] >> 5) << 3 | (d[q2 + 2] >> 5); CH[k2] = (CH[k2] || 0) + 1;
        var mx = Math.max(d[q2], d[q2 + 1], d[q2 + 2]), mn = Math.min(d[q2], d[q2 + 1], d[q2 + 2]);
        if (mx < 90 && mx - mn < 40) dark++;
      }
      if (near < tot * 0.3 || ink < 12) return null;
      var bins = Object.keys(CH).map(function (k) { return CH[k]; }).sort(function (a, b) { return b - a; }), top = 0;
      for (i = 0; i < Math.min(6, bins.length); i++) top += bins[i];
      if (top < ink * 0.85) return null;
      /* çdo pikë afër sfondit (edhe brendësitë e mbyllura nga linjat) → alfa sipas largësisë, ngjyra zbërthehet nga sfondi (skaje të buta pa hale) */
      var x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (i = 0; i < N; i++) {
        var o = i * 4;
        var dd = dist(o);
        if (dd < HI) {
          var a = (dd - LO) / (HI - LO);
          if (a <= 0) { d[o + 3] = 0; continue; }
          d[o] = Math.max(0, Math.min(255, Math.round((d[o] - br * (1 - a)) / a)));
          d[o + 1] = Math.max(0, Math.min(255, Math.round((d[o + 1] - bg * (1 - a)) / a)));
          d[o + 2] = Math.max(0, Math.min(255, Math.round((d[o + 2] - bb * (1 - a)) / a)));
          d[o + 3] = Math.round(d[o + 3] * a);
        }
        if (d[o + 3] > 8) { x = i % w; y = (i - x) / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      if (x1 < 0) return null;
      x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(w - 1, x1 + 2); y1 = Math.min(h - 1, y1 + 2);
      cx.putImageData(id, 0, 0);
      var cw = x1 - x0 + 1, chh = y1 - y0 + 1;
      var out = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(cw, chh) : (function () { var c = document.createElement("canvas"); c.width = cw; c.height = chh; return c; })();
      out.getContext("2d").drawImage(cv, x0, y0, cw, chh, 0, 0, cw, chh);
      return canvasBlob(out, "image/webp", 0.9).then(function (bl) {
        return bl && bl.type === "image/webp" ? bl : canvasBlob(out, "image/png");
      }).then(function (bl) {
        if (!bl || !EXT[bl.type]) return null;
        return bl.arrayBuffer().then(function (ab) { return { bytes: new Uint8Array(ab), type: bl.type, w: cw, h: chh, art: 1, ink: dark > ink * 0.85 ? 1 : 0, k: [cw / w, chh / h] }; });
      });
    }).catch(function () { return null; });
  }
  /* lidhjet e dokumentit (rId → word/media/…), vetëm imazhet e brendshme */
  function readRels(t, base) {
    var R = {}, d = xml(t); if (!d) return R;
    var L = d.getElementsByTagName("Relationship");
    for (var i = 0; i < L.length; i++) {
      var r = L[i], tg = r.getAttribute("Target") || "";
      if (!/\/image$/.test(r.getAttribute("Type") || "") || /^external$/i.test(r.getAttribute("TargetMode") || "")) continue;
      var out = [];
      (tg.charAt(0) === "/" ? tg.slice(1) : base + tg).split("/").forEach(function (x) { if (x === "..") out.pop(); else if (x && x !== ".") out.push(x); });
      R[r.getAttribute("Id")] = out.join("/");
    }
    return R;
  }
  /* përgatit çdo imazh të lidhur: { ok:{name,type,bytes,w,h}, small } ose { bad:"emf"|"svg"|"?" } */
  function prepImages(zip, rels) {
    var byPath = {}, n = 0, M = {};
    return Object.keys(rels).reduce(function (pr, rid) {
      return pr.then(function () {
        var p = rels[rid];
        if (byPath[p]) { M[rid] = byPath[p]; return; }
        return entryBytes(zip, p).then(function (b) {
          var ty = sniff(b);
          if (!EXT[ty]) { M[rid] = byPath[p] = { bad: ty || "?" }; return; }
          return shrink(b, ty).then(function (r) { return artify(r.bytes, r.type).then(function (a) { return a || r; }); }).then(function (r) {
            n++;
            M[rid] = byPath[p] = { ok: { name: "img" + n + "." + EXT[r.type], type: r.type, bytes: r.bytes, w: r.w, h: r.h, art: r.art ? (r.ink ? 2 : 1) : 0, k: r.k }, small: !!r.small };
          });
        }).catch(function () { M[rid] = byPath[p] = { bad: "?" }; });
      });
    }, Promise.resolve()).then(function () { return M; });
  }

  /* ---------- XML ndihmës ---------- */
  function xml(t) { return t ? new DOMParser().parseFromString(t, "application/xml") : null; }
  function kids(el, ln) { var r = []; if (!el) return r; for (var c = el.firstElementChild; c; c = c.nextElementSibling) if (!ln || c.localName === ln) r.push(c); return r; }
  function kid(el, ln) { if (!el) return null; for (var c = el.firstElementChild; c; c = c.nextElementSibling) if (c.localName === ln) return c; return null; }
  function wv(el, a) { return el ? (el.getAttributeNS(W, a || "val") || el.getAttribute("w:" + (a || "val"))) : null; }
  function onOff(el) { if (!el) return undefined; var v = wv(el); return !(v === "0" || v === "false" || v === "off"); }
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  /* vetitë e një rPr → objekt i pjesshëm */
  function rProps(rPr) {
    var o = {}; if (!rPr) return o;
    var b = onOff(kid(rPr, "b")), i = onOff(kid(rPr, "i")), u = kid(rPr, "u"), c = kid(rPr, "color"), sz = kid(rPr, "sz");
    if (b !== undefined) o.b = b;
    if (i !== undefined) o.i = i;
    if (u) o.u = !(wv(u) === "none" || wv(u) === "0");
    if (c && wv(c)) o.color = wv(c);
    if (sz && wv(sz)) o.sz = +wv(sz);
    if (kid(rPr, "vanish")) o.hide = onOff(kid(rPr, "vanish"));
    return o;
  }
  function pProps(pPr) {
    var o = {}; if (!pPr) return o;
    var jc = kid(pPr, "jc"), ol = kid(pPr, "outlineLvl"), np = kid(pPr, "numPr");
    if (jc) o.jc = wv(jc);
    if (ol) o.ol = +wv(ol);
    if (np) { var id = kid(np, "numId"), lv = kid(np, "ilvl"); o.num = { id: id ? wv(id) : null, lvl: lv ? +wv(lv) : 0 }; }
    if (kid(pPr, "pageBreakBefore") && onOff(kid(pPr, "pageBreakBefore"))) o.pbb = true;
    return o;
  }
  function assign(a, b) { for (var k in b) a[k] = b[k]; return a; }

  /* ---------- Stilet ---------- */
  function readStyles(doc) {
    var S = { map: {}, defR: {}, defP: {}, defPara: null };
    if (!doc) return S;
    var dd = doc.getElementsByTagNameNS(W, "docDefaults")[0];
    if (dd) {
      var rd = kid(kid(dd, "rPrDefault"), "rPr"), pd = kid(kid(dd, "pPrDefault"), "pPr");
      S.defR = rProps(rd); S.defP = pProps(pd);
    }
    var st = doc.getElementsByTagNameNS(W, "style");
    for (var i = 0; i < st.length; i++) {
      var s = st[i], id = wv(s, "styleId"), nm = kid(s, "name"), bo = kid(s, "basedOn");
      S.map[id] = { type: wv(s, "type"), name: nm ? wv(nm) : id, based: bo ? wv(bo) : null, r: rProps(kid(s, "rPr")), p: pProps(kid(s, "pPr")) };
      if (wv(s, "type") === "paragraph" && /^(1|true|on)$/.test(wv(s, "default") || "")) S.defPara = id;
    }
    return S;
  }
  function chain(S, id, key, seen) {
    seen = seen || {};
    var s = S.map[id]; if (!s || seen[id]) return {};
    seen[id] = 1;
    return assign(chain(S, s.based, key, seen), s[key]);
  }
  function headingLevel(S, id, pp) {
    var seen = {};
    while (id && S.map[id] && !seen[id]) {
      seen[id] = 1;
      var s = S.map[id], t = (s.name || "") + "|" + id, m = /(?:heading|titull[i]?|kreu)\s*([1-9])/i.exec(t);
      if (m) return +m[1] <= 4 ? +m[1] : 4;
      if (/^(title|titull[i]?)$/i.test(s.name || "") || /^(title|titull[i]?)$/i.test(id)) return 1;
      if (/^subtitle|n[eë]ntitull/i.test(s.name || "")) return 2;
      id = s.based;
    }
    if (pp.ol !== undefined && pp.ol >= 0 && pp.ol <= 3) return pp.ol + 1;
    return 0;
  }

  /* ---------- Numërimi ---------- */
  function readNumbering(doc) {
    var N = { abs: {}, num: {} };
    if (!doc) return N;
    kids(doc.documentElement, "abstractNum").forEach(function (a) {
      var lv = {};
      kids(a, "lvl").forEach(function (l) {
        var f = kid(l, "numFmt"), t = kid(l, "lvlText"), st = kid(l, "start");
        lv[+wv(l, "ilvl")] = { fmt: f ? wv(f) : "bullet", text: t ? wv(t) : "", start: st ? +wv(st) : 1 };
      });
      N.abs[wv(a, "abstractNumId")] = lv;
    });
    kids(doc.documentElement, "num").forEach(function (n) { var a = kid(n, "abstractNumId"); N.num[wv(n, "numId")] = a ? wv(a) : null; });
    return N;
  }
  function roman(n) { var r = "", v = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1], s = ["m", "cm", "d", "cd", "c", "xc", "l", "xl", "x", "ix", "v", "iv", "i"]; for (var i = 0; i < v.length; i++) while (n >= v[i]) { r += s[i]; n -= v[i]; } return r; }
  function fmtNum(n, f) {
    if (f === "lowerLetter") return String.fromCharCode(96 + ((n - 1) % 26) + 1);
    if (f === "upperLetter") return String.fromCharCode(64 + ((n - 1) % 26) + 1);
    if (f === "lowerRoman") return roman(n);
    if (f === "upperRoman") return roman(n).toUpperCase();
    return String(n);
  }

  /* ---------- Ngjyra & madhësia ---------- */
  function colorOk(c) {
    if (!c || !/^[0-9a-f]{6}$/i.test(c)) return null;
    var r = parseInt(c.substr(0, 2), 16), g = parseInt(c.substr(2, 2), 16), b = parseInt(c.substr(4, 2), 16);
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx < 0x50 && mx - mn < 0x30) return null;   /* e zezë / gri e errët → ngjyra e temës */
    if (mn > 0xe6) return null;                      /* e bardhë → e padukshme në temë të çelët */
    return "#" + c.toLowerCase();
  }
  function sizeClass(sz, base) {
    if (!sz || !base) return "";
    var r = sz / base;
    return r >= 1.6 ? "dx-s3" : r >= 1.3 ? "dx-s2" : r >= 1.1 ? "dx-s1" : r <= 0.88 ? "dx-sm" : "";
  }

  /* ---------- Shndërrimi ---------- */
  function convert(docX, S, N, IM) {
    var warn = {}, out = [], parts = [], hid = 0, counters = {}, used = {}, lastFig = null;
    IM = IM || {};
    var baseR = assign(assign({}, S.defR), S.defPara ? chain(S, S.defPara, "r") : {});
    var base = baseR.sz || 22;
    function w(k) { warn[k] = (warn[k] || 0) + 1; }

    function runFmt(pr, rEl, inHead) {
      var rPr = kid(rEl, "rPr"), cs = rPr && kid(rPr, "rStyle");
      var f = assign(assign({}, pr), cs ? chain(S, wv(cs), "r") : {});
      assign(f, rProps(rPr));
      return { b: !!f.b, i: !!f.i, u: !!f.u, c: colorOk(f.color), s: inHead ? "" : sizeClass(f.sz, base), hide: !!f.hide };
    }
    function wrap(f, h) {
      if (f.u) h = "<u>" + h + "</u>";
      if (f.i) h = "<i>" + h + "</i>";
      if (f.b) h = "<b>" + h + "</b>";
      if (f.c || f.s) h = "<span" + (f.s ? ' class="' + f.s + '"' : "") + (f.c ? ' style="color:' + f.c + '"' : "") + ">" + h + "</span>";
      return h;
    }

    /* mbledh copat e një paragrafi: {f, t} ose {pg:true} */
    function collect(el, pr, inHead, segs) {
      for (var c = el.firstElementChild; c; c = c.nextElementSibling) {
        var ln = c.localName;
        if (ln === "r") {
          var f = runFmt(pr, c, inHead); if (f.hide) continue;
          for (var x = c.firstElementChild; x; x = x.nextElementSibling) {
            var xl = x.localName;
            if (xl === "t") segs.push({ f: f, t: esc(x.textContent) });
            else if (xl === "tab" || xl === "ptab") segs.push({ f: f, t: "\u2003" });
            else if (xl === "br" || xl === "cr") {
              if (wv(x, "type") === "page") segs.push({ pg: true });
              else segs.push({ f: f, t: "<br>" });
            }
            else if (xl === "noBreakHyphen") segs.push({ f: f, t: "-" });
            else if (xl === "drawing" || xl === "pict" || xl === "object" || xl === "AlternateContent") pics(x, segs);
          }
        } else if (ln === "hyperlink" || ln === "ins" || ln === "smartTag" || ln === "fldSimple" || ln === "customXml" || ln === "moveTo") {
          collect(c, pr, inHead, segs);
        } else if (ln === "sdt") {
          collect(kid(c, "sdtContent") || c, pr, inHead, segs);
        }
      }
      return segs;
    }
    /* imazhet e një objekti grafik: DrawingML (a:blip r:embed) ose VML (v:imagedata r:id); madhësia në px CSS */
    function emu(v) { v = +v; return v > 0 ? Math.round(v / 9525) : 0; }
    function pt(st, k) {
      var m = new RegExp("(?:^|;)\\s*" + k + "\\s*:\\s*([\\d.]+)(pt|px|in|cm|mm)?", "i").exec(st || ""); if (!m) return 0;
      var v = +m[1], u = (m[2] || "px").toLowerCase();
      return Math.round(u === "pt" ? v * 96 / 72 : u === "in" ? v * 96 : u === "cm" ? v * 96 / 2.54 : u === "mm" ? v * 96 / 25.4 : v);
    }
    function pics(el, segs) {
      if (el.localName === "AlternateContent") {
        var ch = kid(el, "Choice"), fb = kid(el, "Fallback");
        el = ch && ch.getElementsByTagNameNS("*", "blip").length ? ch : fb || ch || el;
      }
      var found = [], i, L = el.getElementsByTagNameNS("*", "blip");
      for (i = 0; i < L.length; i++) {
        var b = L[i], ex = null, up = b.parentNode;
        while (up && up !== el && !ex) { if (up.localName === "inline" || up.localName === "anchor") ex = kid(up, "extent"); up = up.parentNode; }
        if (!ex && el.localName === "drawing") { var ia = kid(el, "inline") || kid(el, "anchor"); ex = ia && kid(ia, "extent"); }
        found.push({ rid: b.getAttributeNS(RNS, "embed") || b.getAttribute("r:embed"), w: ex ? emu(ex.getAttribute("cx")) : 0, h: ex ? emu(ex.getAttribute("cy")) : 0 });
      }
      if (!found.length) {
        L = el.getElementsByTagNameNS("*", "imagedata");
        for (i = 0; i < L.length; i++) {
          var d = L[i], sh = d.parentNode, st = sh && sh.getAttribute ? sh.getAttribute("style") : "";
          found.push({ rid: d.getAttributeNS(RNS, "id") || d.getAttribute("r:id"), w: pt(st, "width"), h: pt(st, "height") });
        }
      }
      if (!found.length) { w("obj"); return; }
      found.forEach(function (x) {
        var m = x.rid && IM[x.rid];
        if (!m) { w("obj"); return; }
        if (m.bad) { w(m.bad === "emf" ? "emf" : m.bad === "svg" ? "svg" : "obj"); return; }
        var o = m.ok, wd = x.w || o.w, ht = x.h || o.h;
        if (o.k && wd) { if (x.w) wd = Math.max(1, Math.round(wd * o.k[0])); if (x.h) ht = Math.max(1, Math.round(ht * o.k[1])); }   // pas prerjes së skajeve bosh
        if (wd && o.w && o.h && (!ht || Math.abs(wd / ht - o.w / o.h) > 0.02 * (o.w / o.h))) ht = Math.round(wd * o.h / o.w);
        used[o.name] = m;
        segs.push({ img: o.name, w: wd, h: ht, art: o.art });
      });
    }
    function imgTag(s) { return '<img data-dx="' + s.img + '" alt=""' + (s.art ? ' class="dx-art' + (s.art === 2 ? " dx-ink" : "") + '"' : "") + (s.w ? ' width="' + Math.min(s.w, 9999) + '"' : "") + (s.h ? ' height="' + Math.min(s.h, 9999) + '"' : "") + ">"; }
    function joinSegs(segs) {
      var h = "", cur = null, buf = "";
      function flush() { if (cur && buf) h += wrap(cur, buf); buf = ""; }
      segs.forEach(function (s) {
        if (s.img) { flush(); cur = null; h += imgTag(s); return; }
        var k = s.f.b + "" + s.f.i + s.f.u + s.f.c + s.f.s;
        if (!cur || cur.k !== k) { flush(); cur = assign({ k: k }, s.f); }
        buf += s.t;
      });
      flush();
      return h;
    }
    function listPrefix(pp) {
      if (!pp.num || !pp.num.id || pp.num.id === "0") return "";
      var an = N.num[pp.num.id], lvls = an != null ? N.abs[an] : null, L = pp.num.lvl || 0;
      var def = lvls && lvls[L];
      if (!def) return "• ";
      var cn = counters[pp.num.id] = counters[pp.num.id] || {};
      cn[L] = (cn[L] == null ? def.start : cn[L] + 1);
      for (var k in cn) if (+k > L) delete cn[k];
      if (def.fmt === "bullet") return "• ";
      if (def.fmt === "none") return "";
      var t = (def.text || "%" + (L + 1) + ".").replace(/%(\d)/g, function (_, d) {
        var lv = +d - 1, dl = lvls[lv] || def;
        return fmtNum(cn[lv] != null ? cn[lv] : dl.start, dl.fmt);
      });
      return esc(t) + " ";
    }

    function para(p, inline) {
      var pPr = kid(p, "pPr"), ps = pPr && kid(pPr, "pStyle"), sid = ps ? wv(ps) : S.defPara;
      var pp = assign(assign(assign({}, S.defP), sid ? chain(S, sid, "p") : {}), pProps(pPr));
      var pr = assign(assign({}, S.defR), sid ? chain(S, sid, "r") : {});
      var lvl = headingLevel(S, sid, pp);
      var segs = collect(p, pr, !!lvl, []);
      if (inline) return joinSegs(segs.filter(function (s) { return !s.pg; }));
      var fig = lastFig; lastFig = null;
      /* «Caption» menjëherë pas një imazhi → <figcaption> brenda figurës */
      if (fig && isCaption(S, sid)) {
        var cap = joinSegs(segs.filter(function (s) { return !s.pg && !s.img; }));
        if (plain(cap)) { out[fig.idx] = '<figure class="pat-inline-art">' + fig.imgs + "<figcaption>" + cap + "</figcaption></figure>"; return; }
      }
      if (pp.pbb) out.push('<hr class="dx-pg">');
      var jc = pp.jc, al = "";
      if (jc === "both" || jc === "distribute") al = "justify";
      else if (jc === "center") al = "center";
      else if (jc === "right" || jc === "end") al = "right";
      else if (jc === "left" || jc === "start") al = "left";
      var pre = listPrefix(pp), chunks = [[]];
      segs.forEach(function (s) { if (s.pg) chunks.push([]); else chunks[chunks.length - 1].push(s); });
      chunks.forEach(function (ch, idx) {
        if (idx > 0) out.push('<hr class="dx-pg">');
        /* paragraf vetëm me imazhe: në qendër → figurë (stili i autorit), përndryshe me rreshtimin e paragrafit */
        var onlyImg = !lvl && ch.some(function (s) { return s.img; }) && ch.every(function (s) { return s.img || !s.t || !plain(s.t).replace(/\u2003/g, ""); });
        if (onlyImg) {
          var imgs = ch.filter(function (s) { return s.img; }).map(imgTag).join(" ");
          out.push(al === "center" ? '<figure class="pat-inline-art">' + imgs + "</figure>" : "<p" + (al ? ' style="text-align:' + al + '"' : "") + ">" + imgs + "</p>");
          lastFig = { idx: out.length - 1, imgs: imgs };
          return;
        }
        var body = joinSegs(ch);
        if (idx === 0) body = pre + body;
        if (!body && chunks.length > 1) return;
        var st = al ? ' style="text-align:' + al + '"' : "";
        if (lvl && body) {
          var tg = "h" + lvl, idA = "";
          if (lvl <= 3) { hid++; idA = ' id="p-' + hid + '"'; parts.push({ title: plain(body), anchor: "p-" + hid }); }
          out.push("<" + tg + idA + st + ">" + body + "</" + tg + ">");
        } else out.push("<p" + st + ">" + (body || "<br>") + "</p>");
      });
    }
    function table(t) {
      w("tbl");
      kids(t, "tr").forEach(function (tr) {
        var cells = kids(tr, "tc").map(function (tc) {
          var ps = []; walkInline(tc, ps); return ps.filter(Boolean).join("<br>");
        }).filter(Boolean);
        if (cells.length) out.push("<p>" + cells.join(" \u00b7 ") + "</p>");
      });
    }
    function walkInline(el, acc) {
      for (var c = el.firstElementChild; c; c = c.nextElementSibling) {
        if (c.localName === "p") acc.push(para(c, true));
        else if (c.localName === "tbl") kids(c, "tr").forEach(function (tr) { kids(tr, "tc").forEach(function (tc) { walkInline(tc, acc); }); });
        else if (c.localName === "sdt") walkInline(kid(c, "sdtContent") || c, acc);
      }
    }
    function block(el) {
      for (var c = el.firstElementChild; c; c = c.nextElementSibling) {
        if (c.localName === "p") para(c);
        else if (c.localName === "tbl") table(c);
        else if (c.localName === "sdt") block(kid(c, "sdtContent") || c);
        else if (c.localName === "customXml") block(c);
      }
    }
    var body = docX.getElementsByTagNameNS(W, "body")[0];
    if (!body) throw new Error("word/document.xml pa trup (w:body)");
    block(body);
    /* hiq ndarjet e faqeve në fund */
    var HR = '<hr class="dx-pg">';
    out = out.filter(function (x, i) { return x !== HR || (i > 0 && out[i - 1] !== HR); });
    while (out.length && out[0] === HR) out.shift();
    while (out.length && out[out.length - 1] === HR) out.pop();
    var warnings = [], images = [], small = 0;
    Object.keys(used).forEach(function (k) { images.push(used[k].ok); if (used[k].small) small++; });
    if (warn.emf) warnings.push(warn.emf + " imazhe EMF/WMF nuk shfaqen dot në telefon dhe u hoqën (në Word: kliko djathtas → «Ruaj si foto» si PNG, pastaj fute sërish).");
    if (warn.svg) warnings.push(warn.svg + " imazhe SVG u hoqën për siguri (përdor PNG ose JPG).");
    if (warn.obj) warnings.push("U hoqën " + warn.obj + " objekte grafike pa foto (forma, diagrame, kuti teksti).");
    if (small) warnings.push(small + " imazhe të mëdha u zvogëluan që të ngarkohen shpejt.");
    if (warn.tbl) warnings.push(warn.tbl + " tabela u kthyen në rreshta teksti.");
    return { html: out.join("\n"), parts: parts, warnings: warnings, images: images };
  }
  function isCaption(S, id) {
    var seen = {};
    while (id && S.map[id] && !seen[id]) { seen[id] = 1; if (/caption|legjend|p[eë]rshkrim|mbishkrim/i.test((S.map[id].name || "") + "|" + id)) return true; id = S.map[id].based; }
    return false;
  }
  function plain(h) { return h.replace(/<br>/g, " ").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim(); }

  function toHtml(buf) {
    return Promise.resolve().then(function () {
      var zip = readZip(buf), docName = "word/document.xml";
      if (!zip[docName]) docName = Object.keys(zip).filter(function (n) { return /^word\/document\d*\.xml$/.test(n); })[0];
      if (!docName) throw new Error("Nuk u gjet word/document.xml");
      var relName = docName.replace(/^word\//, "word/_rels/") + ".rels";
      return Promise.all([entryText(zip, docName), entryText(zip, "word/styles.xml"), entryText(zip, "word/numbering.xml"),
        entryText(zip, relName).then(function (t) { return prepImages(zip, readRels(t, "word/")); }).catch(function () { return {}; })]);
    }).then(function (t) {
      var d = xml(t[0]);
      if (!d || d.getElementsByTagName("parsererror").length) throw new Error("document.xml i dëmtuar");
      var S = readStyles(xml(t[1])), N = { abs: {}, num: {} }, extra = [];
      try { N = readNumbering(xml(t[2])); } catch (e) { extra.push("Numërimi i listave u thjeshtua."); }
      var r = convert(d, S, N, t[3]);
      r.html = sanitize(r.html);
      r.warnings = r.warnings.concat(extra);
      return r;
    });
  }

  /* ---------- Pastrimi (whitelist) ---------- */
  var OK = { P: 1, BR: 1, B: 1, STRONG: 1, I: 1, EM: 1, U: 1, SPAN: 1, H1: 1, H2: 1, H3: 1, H4: 1, HR: 1, IMG: 1, FIGURE: 1, FIGCAPTION: 1 };
  var DROP = { SCRIPT: 1, STYLE: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, TEMPLATE: 1, NOSCRIPT: 1, SVG: 1, MATH: 1, HEAD: 1, TITLE: 1, TEXTAREA: 1, SELECT: 1, BUTTON: 1, PICTURE: 1, SOURCE: 1, VIDEO: 1, AUDIO: 1, CANVAS: 1, FORM: 1, INPUT: 1, LINK: 1, META: 1, BASE: 1, FRAME: 1, FRAMESET: 1, APPLET: 1 };
  var VOID = { BR: 1, HR: 1 };
  /* imazhet: vetëm skedarë të aplikacionit / depos live (relative, pa «..»), ose data-dx (parapamja para ngarkimit, src e vë aplikacioni) */
  var IMG_SRC = /^(?:sherbesat|libra|img)\/[\w./-]+\.(?:webp|png|jpe?g|gif)$/i, IMG_DX = /^img\d{1,4}\.(?:webp|png|jpg|gif)$/;
  function imgAttrs(c) {
    var src = c.getAttribute("src") || "", dx = c.getAttribute("data-dx") || "", a;
    if (IMG_SRC.test(src) && src.indexOf("..") < 0 && src.indexOf("//") < 0) a = ' src="' + attrEsc(src) + '"';
    else if (IMG_DX.test(dx)) a = ' data-dx="' + dx + '"';
    else return null;
    a += ' alt="' + attrEsc(String(c.getAttribute("alt") || "").slice(0, 200)) + '"';
    ["width", "height"].forEach(function (k) { var v = c.getAttribute(k); if (v && /^\d{1,4}$/.test(v) && +v > 0) a += " " + k + '="' + +v + '"'; });
    var cl = (c.getAttribute("class") || "").split(/\s+/).filter(function (x) { return x === "dx-art" || x === "dx-ink"; });
    if (cl.indexOf("dx-art") >= 0) a += ' class="' + cl.join(" ") + '"';   // grafikë pa sfond (dx-ink: bojë e zezë, ndriçohet në temën e errët)
    return a;
  }
  var CLS = { "dx-s1": 1, "dx-s2": 1, "dx-s3": 1, "dx-sm": 1, "dx-pg": 1 };
  function cleanStyle(v) {
    var o = [];
    String(v).split(";").forEach(function (d) {
      var i = d.indexOf(":"); if (i < 0) return;
      var k = d.slice(0, i).trim().toLowerCase(), val = d.slice(i + 1).trim().toLowerCase();
      if (k === "color" && /^#[0-9a-f]{3}(?:[0-9a-f]{3})?$/.test(val)) o.push("color:" + val);
      else if (k === "text-align" && /^(left|right|center|justify)$/.test(val)) o.push("text-align:" + val);
    });
    return o.join(";");
  }
  function attrEsc(s) { return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); }
  function sanitize(html) {
    if (html == null || html === "") return "";
    var doc = new DOMParser().parseFromString("<!DOCTYPE html><body>" + String(html), "text/html");
    var h = "";
    function walk(n) {
      for (var c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) { h += esc(c.nodeValue); continue; }
        if (c.nodeType !== 1) continue;
        var tg = c.tagName.toUpperCase();
        if (DROP[tg]) continue;
        if (!OK[tg]) { walk(c); continue; }
        var t = tg.toLowerCase(), a = "";
        if (tg === "IMG") { a = imgAttrs(c); if (a != null) h += "<img" + a + ">"; continue; }
        if (tg === "FIGURE" || tg === "FIGCAPTION") {
          if (tg === "FIGURE" && !/(^|\s)pat-inline-art(\s|$)/.test(c.getAttribute("class") || "")) { walk(c); continue; }
          h += "<" + t + (tg === "FIGURE" ? ' class="pat-inline-art"' : "") + ">"; walk(c); h += "</" + t + ">"; continue;
        }
        var st =c.getAttribute("style"), cl = c.getAttribute("class"), id = c.getAttribute("id");
        if (cl) { cl = cl.split(/\s+/).filter(function (x) { return CLS[x]; }).join(" "); if (cl) a += ' class="' + cl + '"'; }
        if (id && /^p-\d+$/.test(id)) a += ' id="' + id + '"';
        else if (id && /^[a-z0-9-]{1,40}$/.test(id)) a += ' id="sva-' + id.replace(/^sva-/, "") + '"';   // id-të e agjentit të autorit (pjesët): me parashtesë, pa u përplasur me id-të e aplikacionit
        if (st && t !== "br" && t !== "hr") { st = cleanStyle(st); if (st) a += ' style="' + attrEsc(st) + '"'; }
        if (VOID[tg]) { h += "<" + t + a + ">"; continue; }
        h += "<" + t + a + ">"; walk(c); h += "</" + t + ">";
      }
    }
    walk(doc.body);
    return h;
  }

  root.FSDocx = { toHtml: toHtml, sanitize: sanitize };
})(typeof window !== "undefined" ? window : this);
