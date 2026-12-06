/* progress.js - remembers the last screen and reopens it after a refresh */
(function () {
  const KEY = "tl_progress";
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } };
  const write = o => { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(read(), o))); } catch (e) {} };

  // remember the screen each time one is opened
  const _od = window.openDash;
  if (typeof _od === "function") window.openDash = function (name) { write({tab: name}); return _od.apply(this, arguments); };

  // reopen the saved screen (called once after the login is restored)
  window.tlRestore = function () {
    const p = read();
    if (p.tab && typeof window.openDash === "function") { try { AN = p.tab; window.openDash(p.tab); } catch (e) { console.warn("restore:", e); } }
  };

  // forget it on log out so the next person starts fresh
  const _out = window.out;
  if (typeof _out === "function") window.out = async function () { try { localStorage.removeItem(KEY); } catch (e) {} return _out.apply(this, arguments); };
})();
