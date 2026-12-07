/* choose.js - new accounts pick Customer or Tradesperson after verifying their email */
(function () {
  // after loading the account: if this person has never chosen, send them to the choice screen
  const _lm = window.loadMe;
  window.loadMe = async function () {
    const ok = await _lm.apply(this, arguments);
    try {
      if (!ok) return ok;
      const {data: {user}} = await SB.auth.getUser();
      const chosen = user && user.user_metadata && user.user_metadata.role_chosen;
      if (user && !chosen && role == "c" && !PF.done) { PF.role = null; AN = "pf"; }
    } catch (e) { console.warn("choose:", e); }
    return ok;
  };

  // when they press "Continue as ...", save the choice on the account first
  const _cont = window.cont;
  if (typeof _cont === "function") window.cont = async function (r) {
    try {
      const u = await SB.from("profiles").update({role: r == "t" ? "tradesperson" : "customer"}).eq("id", ME_ID);
      if (u.error) throw u.error;
      await SB.auth.updateUser({data: {role_chosen: true}});
    } catch (e) { alert("Could not save your choice: " + (e.message || e)); return; }
    return _cont.apply(this, arguments);
  };
})();
