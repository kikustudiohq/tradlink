/* progress.js - remembers the last screen and tab, and reopens them after a refresh */
(function () {
  const KEY = "tl_progress";
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } };
  const write = o => { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(read(), o))); } catch (e) {} };

  // take a copy of what was saved before this page load changes anything
  const saved = read();

  // remember each screen that opens
  const _view = window.view;
  if (typeof _view === "function") window.view = function (name) { write({view: name}); return _view.apply(this, arguments); };

  // remember each dashboard tab that opens
  const _od = window.openDash;
  if (typeof _od === "function") window.openDash = function (name) { write({tab: name}); return _od.apply(this, arguments); };

  // reopen where the person was (runs once, after the login is restored)
  window.tlRestore = function () {
    try {
      if (saved.view && saved.view !== "dash" && typeof window.view === "function") { window.view(saved.view); return; }
      if (saved.tab && typeof window.openDash === "function") { AN = saved.tab; window.openDash(saved.tab); }
    } catch (e) { console.warn("restore:", e); }
  };

  // forget everything on log out, so the next person starts fresh
  const _out = window.out;
  if (typeof _out === "function") window.out = async function () { try { localStorage.removeItem(KEY); } catch (e) {} return _out.apply(this, arguments); };
})();
