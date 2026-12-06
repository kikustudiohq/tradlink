/* progress.js - remembers the last screen the person was on */
(function () {
  const KEY = "tl_progress";
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } };
  const write = o => { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(read(), o))); } catch (e) {} };

  // remember the screen each time one is opened
  const _od = window.openDash;
  if (typeof _od === "function") window.openDash = function (name) { write({tab: name}); return _od.apply(this, arguments); };

  // put the saved screen back (called once after login is restored)
  window.tlRestore = function () { const p = read(); if (p.tab && typeof AN !== "undefined") AN = p.tab; };

  // forget it on log out so the next person starts fresh
  const _out = window.out;
  if (typeof _out === "function") window.out = async function () { try { localStorage.removeItem(KEY); } catch (e) {} return _out.apply(this, arguments); };
})();
