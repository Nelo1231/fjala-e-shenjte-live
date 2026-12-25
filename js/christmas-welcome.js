/* Urimi i Krishtlindjes 2026 – vetëm një herë në këtë pajisje. */
(() => {
  "use strict";
  const from = Date.parse("2026-12-25T00:00:00+01:00");
  const until = Date.parse("2026-12-26T00:00:00+01:00");
  const key = "fs.christmasWelcome.2026";
  const active = () => Date.now() >= from && Date.now() < until;
  const seen = () => { try { return localStorage.getItem(key) === "1"; } catch (_) { return false; } };
  if (!active() || seen()) return;

  const art = new Image();
  art.alt = "Kopertina e Krishtlindjes: Ja, Krishti lind, lavdërojeni!";
  art.className = "fs-xmas-art";
  art.decoding = "async";
  let imageReady = false, opened = false, loaded = false, observer;
  function tryOpen() {
    if (opened || !loaded || !imageReady || !active() || seen() || document.getElementById("splash") || document.hidden) return;
    opened = true;
    if (observer) observer.disconnect();
    document.removeEventListener("visibilitychange", tryOpen);
    const dlg = document.createElement("dialog");
    dlg.id = "fsChristmasWelcome";
    dlg.className = "fs-xmas-welcome";
    dlg.setAttribute("aria-labelledby", "fsXmasTitle");
    dlg.setAttribute("aria-describedby", "fsXmasMessage");
    const wrap = document.createElement("div");
    wrap.className = "fs-xmas-content";
    wrap.appendChild(art);
    const msg = document.createElement("div");
    msg.className = "fs-xmas-message";
    msg.innerHTML = '<h2 id="fsXmasTitle">Ja, Krishti lind, lavdërojeni!</h2><p id="fsXmasMessage">Fjala e Shenjtë ju uron gëzuar Lindjen e Perëndisë dhe Shpëtimtarit tonë Jisu Krisht!</p>';
    const button = document.createElement("button");
    button.type = "button";
    button.className = "fs-xmas-continue";
    button.textContent = "Vazhdo";
    const close = document.createElement("button");
    close.type = "button"; close.className = "fs-xmas-close";
    close.setAttribute("aria-label", "Mbyll urimin");
    close.textContent = "×";
    wrap.append(msg, button);
    dlg.append(wrap, close);
    document.body.appendChild(dlg);

    const previous = document.activeElement;
    const originalBack = window.FSBack;
    let closed = false;
    const dismiss = () => {
      if (closed) return;
      closed = true;
      if (dlg.open && typeof dlg.close === "function") dlg.close();
      dlg.remove();
      if (window.FSBack === back) window.FSBack = originalBack;
      try { if (previous && previous.isConnected && typeof previous.focus === "function") previous.focus({preventScroll:true}); } catch (_) {}
    };
    const back = () => { dismiss(); return "ok"; };
    button.addEventListener("click", dismiss);
    close.addEventListener("click", dismiss);
    dlg.addEventListener("cancel", e => { e.preventDefault(); dismiss(); });
    dlg.addEventListener("close", dismiss);
    dlg.addEventListener("click", e => { if (e.target === dlg) dismiss(); });
    if (typeof dlg.showModal === "function") { try { dlg.showModal(); } catch (_) { dlg.setAttribute("open",""); } }
    else dlg.setAttribute("open","");
    if (typeof originalBack === "function") window.FSBack = back;
    try { localStorage.setItem(key, "1"); } catch (_) {}
    try { button.focus({preventScroll:true}); } catch (_) {}
  }
  function start() {
    loaded = true;
    observer = new MutationObserver(tryOpen);
    observer.observe(document.body, {childList:true});
    document.addEventListener("visibilitychange", tryOpen);
    tryOpen();
    // Nëse imazhi nuk gjendet, mos pengo nisjen dhe mos e shëno urimin të lexuar.
    setTimeout(() => { if (!opened) { if (observer) observer.disconnect(); document.removeEventListener("visibilitychange",tryOpen); } }, 20000);
  }
  art.onload = () => { imageReady = true; tryOpen(); };
  art.src = "img/krishtlindje-urimi-2026.jpg";
  if (art.complete && art.naturalWidth > 0) imageReady = true;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, {once:true});
  else start();
})();
