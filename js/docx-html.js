/* docx-html.js — Shndërron një skedar Word (.docx) në HTML të pastër, duke ruajtur faqosjen e autorit.
 * Pa librari: ZIP-i lexohet vetë, entry-t zbërthehen me DecompressionStream("deflate-raw").
 * API:
 *   FSDocx.toHtml(arrayBuffer) → Promise<{ html, parts:[{title, anchor}], warnings:[] }>
 *     ruan: rreshtimin (w:jc), titujt (h1–h4, id p-N për h1–h3), b/i/u, ngjyrat (jo të zezën),
 *     madhësinë relative (dx-s1/2/3, dx-sm), <br>, ndarjet e faqeve (<hr class="dx-pg">), listat e thjeshta.
 *   FSDocx.sanitize(html) → string  — lë vetëm p, br, b, strong, i, em, u, span, h1–h4, hr
 *     dhe atributet style (color:#hex, text-align), class (dx-*), id (p-N). Gjithçka tjetër hiqet.
 */
(function (root) {
  "use strict";
  var W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";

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
  function convert(docX, S, N) {
    var warn = {}, out = [], parts = [], hid = 0, counters = {};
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
            else if (xl === "drawing" || xl === "pict" || xl === "object") w("img");
          }
        } else if (ln === "hyperlink" || ln === "ins" || ln === "smartTag" || ln === "fldSimple" || ln === "customXml" || ln === "moveTo") {
          collect(c, pr, inHead, segs);
        } else if (ln === "sdt") {
          collect(kid(c, "sdtContent") || c, pr, inHead, segs);
        }
      }
      return segs;
    }
    function joinSegs(segs) {
      var h = "", cur = null, buf = "";
      function flush() { if (cur && buf) h += wrap(cur, buf); buf = ""; }
      segs.forEach(function (s) {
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
    var warnings = [];
    if (warn.img) warnings.push("U hoqën " + warn.img + " imazhe/objekte grafike.");
    if (warn.tbl) warnings.push(warn.tbl + " tabela u kthyen në rreshta teksti.");
    return { html: out.join("\n"), parts: parts, warnings: warnings };
  }
  function plain(h) { return h.replace(/<br>/g, " ").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim(); }

  function toHtml(buf) {
    return Promise.resolve().then(function () {
      var zip = readZip(buf), docName = "word/document.xml";
      if (!zip[docName]) docName = Object.keys(zip).filter(function (n) { return /^word\/document\d*\.xml$/.test(n); })[0];
      if (!docName) throw new Error("Nuk u gjet word/document.xml");
      return Promise.all([entryText(zip, docName), entryText(zip, "word/styles.xml"), entryText(zip, "word/numbering.xml")]);
    }).then(function (t) {
      var d = xml(t[0]);
      if (!d || d.getElementsByTagName("parsererror").length) throw new Error("document.xml i dëmtuar");
      var S = readStyles(xml(t[1])), N = { abs: {}, num: {} }, extra = [];
      try { N = readNumbering(xml(t[2])); } catch (e) { extra.push("Numërimi i listave u thjeshtua."); }
      var r = convert(d, S, N);
      r.html = sanitize(r.html);
      r.warnings = r.warnings.concat(extra);
      return r;
    });
  }

  /* ---------- Pastrimi (whitelist) ---------- */
  var OK = { P: 1, BR: 1, B: 1, STRONG: 1, I: 1, EM: 1, U: 1, SPAN: 1, H1: 1, H2: 1, H3: 1, H4: 1, HR: 1 };
  var DROP = { SCRIPT: 1, STYLE: 1, IFRAME: 1, OBJECT: 1, EMBED: 1, TEMPLATE: 1, NOSCRIPT: 1, SVG: 1, MATH: 1, HEAD: 1, TITLE: 1, TEXTAREA: 1, SELECT: 1, BUTTON: 1, IMG: 1, VIDEO: 1, AUDIO: 1, CANVAS: 1, FORM: 1, INPUT: 1, LINK: 1, META: 1, BASE: 1, FRAME: 1, FRAMESET: 1, APPLET: 1 };
  var VOID = { BR: 1, HR: 1 };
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
        var st = c.getAttribute("style"), cl = c.getAttribute("class"), id = c.getAttribute("id");
        if (cl) { cl = cl.split(/\s+/).filter(function (x) { return CLS[x]; }).join(" "); if (cl) a += ' class="' + cl + '"'; }
        if (id && /^p-\d+$/.test(id)) a += ' id="' + id + '"';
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
