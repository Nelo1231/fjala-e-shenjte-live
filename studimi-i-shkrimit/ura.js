/* Ura me aplikacionin «Fjala e Shenjtë»: punon vetëm kur faqja hapet brenda tij (?host=fjala).
   Faqja mbetet më vete; ura kalon vetëm pesë gjëra: gati, a ka diçka të hapur, kthimin, daljen dhe pasazhin që kërkohet. */
(() => {
  if (new URLSearchParams(location.search).get("host") !== "fjala" || window.parent === window) return;
  const LEJOHEN = [location.origin, "https://appassets.androidplatform.net"];
  let prind = "";
  try { prind = (location.ancestorOrigins && location.ancestorOrigins[0]) || new URL(document.referrer).origin; } catch (_) { /* */ }
  if (!LEJOHEN.includes(prind)) return;
  document.documentElement.classList.add("ne-app");
  const nis = (type, d) => window.parent.postMessage(Object.assign({ type }, d), prind);
  let hapur = null, duhet = false, pritje = 0, hapi = null;
  window.FSUra = {
    gati() { nis("fjala-studim-gati"); },
    // kërkimi që mbyllet dhe vargu që hapet në të njëjtin çast janë një ndryshim i vetëm
    hapur(v) { duhet = !!v; clearTimeout(pritje); pritje = setTimeout(() => { if (duhet !== hapur) { hapur = duhet; nis("fjala-studim-hapur", { hapur }); } }, 60); },
    kthehu(f) { hapi = f; },
    dil() { nis("fjala-studim-dil"); },
    vargu(book, ch, v) { nis("fjala-studim-varg", { book, ch, v }); },
  };
  addEventListener("message", (e) => {
    if (e.source === window.parent && e.origin === prind && e.data && e.data.type === "fjala-studim-kthehu") { hapur = null; if (hapi) hapi(); }
  });
  // lidhjet e jashtme: Shkrimi hapet me mjetin e aplikacionit (Dhiata e Re te teksti ynë), të tjerat si çdo lidhje e tij
  addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href^='https://']");
    if (!a) return;
    e.preventDefault();
    // «Hap kapitullin te «Së bashku»» hap pikërisht atë botim
    const m = !a.hasAttribute("data-al1") && a.href.match(/bible\.com\/sq\/bible\/292\/([0-9A-Z]{3})(?:\.(\d+))?(?:\.(\d+(?:-\d+)?))?/);
    nis("fjala-studim-lidhje", { url: a.href, titull: a.textContent.trim().slice(0, 80), book: m ? m[1] : "", ch: m ? +m[2] || 1 : 0, v: m ? m[3] || "" : "" });
  }, true);
  // vendi ku mbeti studimi, sa kohë aplikacioni është i hapur
  const K = "fjala.studimi." + location.pathname.split("/").slice(-2)[0];
  window.FSUra.ruaj = (o) => { try { sessionStorage.setItem(K, JSON.stringify(o)); } catch (_) { /* */ } };
  window.FSUra.lexo = () => { try { return JSON.parse(sessionStorage.getItem(K) || "null"); } catch (_) { return null; } };
})();
