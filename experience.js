/* experience.js - TradeLink
   1. Welcome popup for first-time visitors (email, Google, Facebook, LinkedIn)
   2. Customers must finish their profile before they message or book a tradesperson
   3. A Settings page in the dashboard
   4. A proper Log out button that asks "Are you sure?"
   Load this file LAST, after chat.js and fixes.js. */
(function () {
  /* ================= which social logins are switched on =================
     Change a provider to true ONLY after you have set it up in Supabase
     (Authentication > Sign In / Providers). Until then its button stays hidden. */
  const PROVIDERS = {google: false, facebook: false, linkedin_oidc: false};

  /* ================= styles ================= */
  const st = document.createElement("style");
  st.textContent = `
.tlo{position:fixed;inset:0;z-index:300;background:#050b1acc;display:grid;place-items:center;padding:16px}
.tlm{width:100%;max-width:400px;background:#0f1c33;border:1px solid #223356;border-radius:16px;padding:24px;color:#e9eefc;box-shadow:0 20px 60px #0008;position:relative;box-sizing:border-box}
.tlm h2{margin:0 0 6px;font-size:20px;color:#fff}
.tlm p{margin:0 0 16px;font-size:13px;color:#9fb0d0;line-height:1.45}
.tlm .x{position:absolute;top:10px;right:12px;background:none;border:0;color:#9fb0d0;cursor:pointer;font-size:24px;line-height:1}
.tlm button.tlb{width:100%;display:flex;align-items:center;justify-content:center;gap:10px;padding:11px 14px;margin-top:10px;border-radius:10px;border:1px solid #2b3d63;background:#14264a;color:#fff;font-size:14px;font-weight:600;cursor:pointer}
.tlm button.tlb.pri{background:#1262ff;border-color:#1262ff}
.tlm button.tlb.dng{background:#d92d45;border-color:#d92d45}
.tlm .tll{background:none;border:0;color:#6ea0ff;cursor:pointer;font-size:13px;margin-top:14px;width:100%}
.tlm .or{display:flex;align-items:center;gap:10px;color:#7f90b3;font-size:12px;margin:14px 0 2px}
.tlm .or:before,.tlm .or:after{content:"";flex:1;height:1px;background:#223356}
.tlin{width:100%;box-sizing:border-box;padding:11px 12px;border-radius:10px;border:1px solid #2b3d63;background:#0b1630;color:#fff;font-size:14px}
.tler{color:#ff6b7d;font-size:12px;min-height:16px;margin:6px 0 2px}
.tlset{display:grid;gap:14px;max-width:760px}
.tlset h3{margin:0 0 4px;font-size:15px}
.tlrow{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--line,#223356);font-size:13px}
.tlrow.f{border-top:0}
.tlrow small{display:block;color:var(--mut,#9fb0d0);margin-top:2px}
.tlsw{appearance:none;-webkit-appearance:none;width:42px;height:24px;border-radius:12px;background:#33466b;position:relative;cursor:pointer;flex:none;transition:.15s;border:0}
.tlsw:checked{background:#1262ff}
.tlsw:after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:.15s}
.tlsw:checked:after{left:21px}
.tlred{color:#ff6b7d !important;border-color:#ff6b7d !important}`;
  document.head.appendChild(st);

  /* ================= pop-up helpers ================= */
  function tlAsk(o) {
    return new Promise(res => {
      const w = document.createElement("div"); w.className = "tlo";
      w.innerHTML = '<div class="tlm" role="dialog" aria-modal="true"><h2></h2><p></p><button class="tlb ' + (o.danger ? "dng" : "pri") + '" data-y></button>' + (o.single ? "" : '<button class="tlb" data-n></button>') + "</div>";
      w.querySelector("h2").textContent = o.title || "Are you sure?";
      w.querySelector("p").textContent = o.body || "";
      w.querySelector("[data-y]").textContent = o.ok || "OK";
      const n = w.querySelector("[data-n]"); if (n) n.textContent = o.cancel || "Cancel";
      const key = e => { if (e.key === "Escape") done(false); };
      const done = v => { document.removeEventListener("keydown", key); w.remove(); res(v); };
      w.querySelector("[data-y]").onclick = () => done(true);
      if (n) n.onclick = () => done(false);
      w.onclick = e => { if (e.target === w) done(false); };
      document.addEventListener("keydown", key);
      document.body.appendChild(w); (n || w.querySelector("[data-y]")).focus();
    });
  }
  function tlInput(o) {
    return new Promise(res => {
      const w = document.createElement("div"); w.className = "tlo";
      w.innerHTML = '<div class="tlm" role="dialog" aria-modal="true"><h2></h2><p></p><input class="tlin" type="' + (o.type || "text") + '" autocomplete="off"><div class="tler"></div><button class="tlb pri" data-y></button><button class="tlb" data-n></button></div>';
      w.querySelector("h2").textContent = o.title || "";
      w.querySelector("p").textContent = o.body || "";
      w.querySelector("[data-y]").textContent = o.ok || "OK";
      w.querySelector("[data-n]").textContent = o.cancel || "Cancel";
      const inp = w.querySelector("input"), er = w.querySelector(".tler");
      const key = e => { if (e.key === "Escape") done(null); };
      const done = v => { document.removeEventListener("keydown", key); w.remove(); res(v); };
      const go = () => { const v = inp.value.trim(), m = o.check ? o.check(v) : ""; if (m) { er.textContent = m; return; } done(v); };
      w.querySelector("[data-y]").onclick = go;
      w.querySelector("[data-n]").onclick = () => done(null);
      inp.onkeydown = e => { if (e.key === "Enter") go(); };
      w.onclick = e => { if (e.target === w) done(null); };
      document.addEventListener("keydown", key);
      document.body.appendChild(w); inp.focus();
    });
  }
  window.tlAsk = tlAsk;
  if (!window.tlConfirm) window.tlConfirm = tlAsk;
  const fail = (e, t) => tlAsk({title: t || "Something went wrong", body: (e && e.message) || "Please try again.", ok: "OK", single: true});

  /* ================= 4. log out that asks first ================= */
  const LOGOUT_ICON = '<svg class="i" viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/></svg>';
  const SETTINGS_ICON = '<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
  window.tlLogout = async function () {
    const ok = await tlAsk({title: "Log out of TradeLink?", body: "You will need to log in again to message tradespeople, manage bookings or edit your profile.", ok: "Log out", cancel: "Stay logged in", danger: true});
    if (ok) out();
  };
  window.tlLogoutAll = async function () {
    const ok = await tlAsk({title: "Log out on all devices?", body: "This signs you out of TradeLink on every phone and computer, including this one.", ok: "Log out everywhere", cancel: "Cancel", danger: true});
    if (!ok) return;
    try { await SB.auth.signOut({scope: "global"}); } catch (e) {}
    setTimeout(() => { try { if (U) out(); } catch (e) {} }, 300);
  };

  /* ================= 2. profile needed before contacting tradespeople ================= */
  function profileOk() {
    if (!U) { openAuth("login"); return false; }
    if (typeof PF !== "undefined" && PF.done) return true;
    tlAsk({title: "Complete your profile first", body: "Please finish your profile before you message or book a tradesperson. It only takes a minute and helps keep TradeLink safe and trusted for everyone.", ok: "Complete my profile", cancel: "Not now"})
      .then(y => { if (y) { try { openDash("pf"); } catch (e) {} } });
    return false;
  }
  ["startChat", "openBook"].forEach(n => {
    const f = window[n];
    if (typeof f === "function") window[n] = function () { if (!profileOk()) return; return f.apply(this, arguments); };
  });

  /* ================= 1. welcome popup ================= */
  async function oauth(p) {
    try {
      const r = await SB.auth.signInWithOAuth({provider: p, options: {redirectTo: location.origin + location.pathname}});
      if (r.error) throw r.error;
    } catch (e) { fail(e, "Could not continue"); }
  }
  const seen = () => { try { localStorage.setItem("tl_welcome", "1"); } catch (e) {} };
  function showWelcome() {
    if (document.getElementById("tlwelcome")) return;
    const w = document.createElement("div"); w.className = "tlo"; w.id = "tlwelcome";
    const prov = [["google", "Continue with Google", "G", "#ea4335"], ["facebook", "Continue with Facebook", "f", "#1877f2"], ["linkedin_oidc", "Continue with LinkedIn", "in", "#0a66c2"]].filter(x => PROVIDERS[x[0]]);
    w.innerHTML = '<div class="tlm" role="dialog" aria-modal="true" aria-label="Welcome to TradeLink"><button class="x" aria-label="Close" data-c>&times;</button><h2>Welcome to TradeLink</h2><p>Create a free account or log in to find trusted tradespeople, message them and book jobs.</p>' +
      prov.map(x => '<button class="tlb" data-p="' + x[0] + '"><b style="width:22px;height:22px;border-radius:50%;background:' + x[3] + ';display:grid;place-items:center;font-size:12px">' + x[2] + "</b>" + x[1] + "</button>").join("") +
      (prov.length ? '<div class="or">or</div>' : "") +
      '<button class="tlb pri" data-s>Sign up with email</button><button class="tll" data-l>I already have an account. Log in</button><button class="tll" data-c style="color:#7f90b3;margin-top:4px">Maybe later</button></div>';
    const close = () => { seen(); w.remove(); };
    w.querySelectorAll("[data-c]").forEach(b => b.onclick = close);
    w.querySelector("[data-s]").onclick = () => { close(); openAuth("signup"); };
    w.querySelector("[data-l]").onclick = () => { close(); openAuth("login"); };
    w.querySelectorAll("[data-p]").forEach(b => b.onclick = () => { seen(); oauth(b.dataset.p); });
    w.onclick = e => { if (e.target === w) close(); };
    document.body.appendChild(w);
  }
  (async () => {
    try {
      if (location.hash.includes("access_token") || /[?&]code=/.test(location.search)) return;
      if (localStorage.getItem("tl_welcome")) return;
      const {data: {session}} = await SB.auth.getSession();
      if (session) return;
      setTimeout(() => { if (!U) showWelcome(); }, 1200);
    } catch (e) {}
  })();

  /* ================= 3. settings page ================= */
  let CU = null;
  async function loadCU() { try { CU = (await SB.auth.getUser()).data.user; if (typeof pane !== "undefined" && pane === "st") pn("st"); } catch (e) {} }
  window.tlPref = async function (k, v) {
    try {
      const prefs = Object.assign({}, (CU && CU.user_metadata && CU.user_metadata.prefs) || {}, {[k]: v});
      const r = await SB.auth.updateUser({data: {prefs}}); if (r.error) throw r.error;
      CU = r.data.user;
    } catch (e) { fail(e, "Could not save your choice"); }
  };
  window.tlChangeEmail = async function () {
    const v = await tlInput({title: "Change email address", body: "We will send a confirmation to the new address. Your login changes once you confirm it.", type: "email", ok: "Send confirmation", cancel: "Cancel", check: s => /^\S+@\S+\.\S+$/.test(s) ? "" : "Enter a valid email address."});
    if (!v) return;
    try {
      const r = await SB.auth.updateUser({email: v.toLowerCase()}); if (r.error) throw r.error;
      tlAsk({title: "Check your inbox", body: "We sent a confirmation message to " + v + ". Open it to finish changing your email.", ok: "OK", single: true});
    } catch (e) { fail(e, "Could not change your email"); }
  };
  window.tlExport = async function () {
    try {
      const get = async (q) => { try { return (await q).data; } catch (e) { return null; } };
      const data = {
        exported_at: new Date().toISOString(),
        account: {id: ME_ID, email: CU && CU.email},
        profile: await get(SB.from("profiles").select("*").eq("id", ME_ID).maybeSingle()),
        private_details: await get(SB.from("profile_private").select("*").eq("id", ME_ID).maybeSingle()),
        listing: await get(SB.from("trade_listings").select("*").eq("owner_id", ME_ID).maybeSingle()),
        bookings: await get(SB.from("bookings").select("*"))
      };
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {type: "application/json"}));
      a.download = "my-tradelink-data.json"; document.body.appendChild(a); a.click(); a.remove();
    } catch (e) { fail(e, "Could not export your data"); }
  };
  const row = (title, sub, ctl, first) => '<div class="tlrow' + (first ? " f" : "") + '"><div>' + title + (sub ? "<small>" + sub + "</small>" : "") + "</div>" + ctl + "</div>";
  const btn = (label, fn, extra) => '<button class="btn o ' + (extra || "") + '" style="padding:7px 14px;white-space:nowrap" onclick="' + fn + '">' + label + "</button>";
  PANES.st = function () {
    const p = (CU && CU.user_metadata && CU.user_metadata.prefs) || {};
    const sw = (k, d) => '<input type="checkbox" class="tlsw" ' + ((k in p ? p[k] : d) ? "checked" : "") + " onchange=\"tlPref('" + k + "',this.checked)\">";
    const mode = typeof switchMode === "function"
      ? row("Account mode", "You are in " + (role == "t" ? "Tradesperson" : "Customer") + " mode. One login can do both.", btn(role == "t" ? "Switch to Customer" : "Switch to Tradesperson", "switchMode('" + (role == "t" ? "c" : "t") + "')")) : "";
    return '<div class="tlset"><div><h2>Settings</h2><p class="m">Manage your account, notifications, privacy and support.</p></div>' +
      '<div class="card pad"><h3>Account</h3>' +
      row("Email address", esc(CU ? CU.email || "" : "Loading..."), btn("Change", "tlChangeEmail()"), true) +
      row("Password", "Use a strong password you do not use anywhere else.", btn("Change", "chgPw()")) +
      row("My profile", "Name, photo, location and contact details", btn("Edit", "pn('pf')")) + mode + "</div>" +
      '<div class="card pad"><h3>Notifications</h3>' +
      row("New messages", "Tell me when someone sends me a message", sw("msg", true), true) +
      row("Booking updates", "Requests, confirmations and changes", sw("book", true)) +
      row("Tips and news", "Occasional updates from TradeLink", sw("tips", false)) +
      '<p class="m" style="margin-top:8px">Your choices are saved to your account. Email notifications are being switched on step by step.</p></div>' +
      '<div class="card pad"><h3>Privacy and data</h3>' +
      row("Download my data", "A copy of your profile, listing and bookings", btn("Download", "tlExport()"), true) +
      row("Privacy Policy", "How TradeLink uses and protects your information", btn("Read", "go('privacy')")) +
      row("Terms of Service", "The rules for using TradeLink", btn("Read", "go('terms')")) + "</div>" +
      '<div class="card pad"><h3>Help and support</h3>' +
      row("Contact TradeLink", "Questions, problems or feedback", btn("Contact us", "go('contact')"), true) +
      row("Report a problem", "Something broken or someone behaving badly", btn("Report", "go('contact')")) + "</div>" +
      '<div class="card pad"><h3>Sessions and account</h3>' +
      row("Log out", "Sign out of TradeLink on this device", btn("Log out", "tlLogout()"), true) +
      row("Log out everywhere", "Sign out on every phone and computer", btn("Log out all", "tlLogoutAll()")) +
      row("Delete my account", "Ask us to permanently delete your account and data", btn("Request deletion", "go('contact')", "tlred")) + "</div></div>";
  };

  /* ================= hook into the page ================= */
  onDom(() => {
    if (typeof ME_ID === "undefined" || !ME_ID) return;
    if (!CU || CU.id !== ME_ID) { if (!CU || CU.id !== ME_ID) loadCU(); }
    const sd = document.querySelector("#dash .sd"); if (!sd) return;
    const lo = sd.querySelector("a.lo");
    if (lo && !lo.dataset.tl) {
      lo.dataset.tl = "1"; lo.innerHTML = LOGOUT_ICON + "Log out";
      lo.onclick = e => { e.preventDefault(); tlLogout(); };
    }
    if (lo && !sd.querySelector("a.tlst")) {
      const a = document.createElement("a"); a.className = "tlst"; a.innerHTML = SETTINGS_ICON + "Settings";
      a.onclick = () => pn("st"); lo.insertAdjacentElement("beforebegin", a);
    }
    if (typeof pane !== "undefined" && pane === "st") sd.querySelectorAll("a").forEach(x => x.classList.toggle("on", x.classList.contains("tlst")));
  });
})();
