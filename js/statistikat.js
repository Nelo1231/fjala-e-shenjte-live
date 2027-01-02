/* Matje e kufizuar: vetëm numër hapjesh të kategorive publike.
   Nuk dërgon emër, profil, URL të plotë, kërkime, tekst, identifikues apo cookies. */
(function () {
  "use strict";
  const endpoint = "https://fjala.pages.dev/api/statistikat";
  const key = "fs.statistikat.off";
  const groups = Object.freeze({
    sherbesat: ["sherbesat","sherbesa-dites","sherbesa-autori","edjela","sherbesa","liturgjia","tipikoja-ditet","tipikoja","mujoret","zbritesoret","perleshoret"],
    shkrimi: ["bibla","studimi","dhiata-re","dhiata","ungjilli","apostulli","profecite"],
    ikonat: ["ikona"],
    lajmet: ["lajmet","lajmet-arkiva","lajmi","lajm","gazetat","gazeta","mitropolite","kishat","vatikani","fanari","seksion","arkiv","postim"],
    psaltiri: ["psaltiri","kathizma"],
    librat: ["veprat","etrit","eterit","libraria","biblioteka","noli","kanonet","jerontikoni","dorotheu","maksim-mistagogjia","maksim-dashuria","maksim-fjala-asketike","maksim-teologjia"],
    muzika: ["himne-bizantine","himne-gregoriane"],
    kalendari: ["kalendari","dita","sinaksari","viti","pashkalia"],
    theniet: ["theniet"],
    radioja: ["radioja"]
  });
  const allowed = new Set([...Object.keys(groups)]);
  const origins = new Set(["https://fjala.pages.dev","https://nelo1231.github.io","https://appassets.androidplatform.net"]);
  let current = null;
  function enabled() {
    try {
      if (!origins.has(location.origin) || navigator.globalPrivacyControl === true ||
          navigator.doNotTrack === "1" || window.doNotTrack === "1") return false;
      return localStorage.getItem(key) !== "1";
    } catch (_) { return false; }
  }
  function setEnabled(on) {
    try { localStorage.setItem(key, on ? "0" : "1"); } catch (_) {}
    current = null;
    return enabled();
  }
  function category(hash) {
    const parts = String(hash || "").replace(/^#\/?/, "").split(/[/?#]/);
    const first = parts[0];
    if (first === "kreu") return parts[1] === "lajmet" ? "lajmet" : parts[1] === "theniet" ? "theniet" : null;
    if (first === "kisha" && parts[1] === "l") return "lajmet";
    // Shmang qëllimisht rrëfimin, lutjet personale, shënimet, profilin, administratorin dhe kërkimet.
    for (const group of Object.keys(groups)) if (groups[group].includes(first)) return group;
    return null;
  }
  function emit(section) {
    if (!allowed.has(section) || !enabled() || document.visibilityState !== "visible") return;
    // Pa retry ose radhë offline: mos dyfisho numrat, mos vono përdorimin.
    try {
      fetch(endpoint, { method:"POST", body:section, headers:{"Content-Type":"text/plain"},
        credentials:"omit", referrerPolicy:"no-referrer", cache:"no-store", keepalive:true
      }).catch(() => {});
    } catch (_) {}
  }
  function enter(section) {
    if (section === current) return;
    current = section;
    emit(section);
  }
  window.FSStatistika = Object.freeze({category, enabled, setEnabled, enter,
    route(hash) { enter(category(hash)); },
    // Panele që nuk ndryshojnë adresën.
    panel(section) { emit(section); }
  });
})();
