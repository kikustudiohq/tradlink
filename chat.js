/* chat.js - WhatsApp-style bubbles, live messages and the "typing..." dots */
(function () {
  /* ---------- look ---------- */
  const st = document.createElement("style");
  st.textContent = `
.mb .bb{max-width:72%;padding:9px 13px;font-size:14px;line-height:1.4;box-shadow:0 1px 1px #0003}
.mb .bb.me{align-self:flex-end;background:#0a3a9e;color:#fff;border-radius:14px 14px 3px 14px}
.mb .bb.them{align-self:flex-start;background:#d5e3ff;color:#10203f;border-radius:14px 14px 14px 3px}
.mb .bb small{text-align:right;color:inherit;opacity:.6}
.mb .bb.typing{display:flex;gap:4px;align-items:center;padding:13px 15px;width:auto}
.mb .bb.typing span{width:7px;height:7px;border-radius:50%;background:#4d6fb5;animation:tldot 1.2s infinite ease-in-out}
.mb .bb.typing span:nth-child(2){animation-delay:.2s}
.mb .bb.typing span:nth-child(3){animation-delay:.4s}
@keyframes tldot{0%,60%,100%{transform:translateY(0);opacity:.4}30%{transform:translateY(-4px);opacity:1}}`;
  document.head.appendChild(st);

  /* ---------- typing dots ---------- */
  let tch = null, tcid = null, tready = false, tlast = 0, ttimer = null;
  function removeTyping() { clearTimeout(ttimer); const d = document.getElementById("tdots"); if (d) d.remove(); }
  function showTyping() {
    const b = document.getElementById("mb"); if (!b) return;
    if (!document.getElementById("tdots")) {
      const d = document.createElement("div"); d.id = "tdots"; d.className = "bb them typing";
      d.innerHTML = "<span></span><span></span><span></span>"; b.appendChild(d);
    }
    b.scrollTop = b.scrollHeight;
    clearTimeout(ttimer); ttimer = setTimeout(removeTyping, 3500);
  }
  function typingChannel(cid) {
    if (tcid === cid) return;
    if (tch) { SB.removeChannel(tch); tch = null; }
    tcid = cid; tready = false; removeTyping();
    if (!cid) return;
    tch = SB.channel("typing-" + cid, {config: {broadcast: {self: false}}});
    tch.on("broadcast", {event: "typing"}, p => { if (p.payload && p.payload.from !== ME_ID) showTyping(); })
       .subscribe(s => { tready = s === "SUBSCRIBED"; });
  }

  /* ---------- live messages ---------- */
  function appendBubble(m) {
    const b = document.getElementById("mb"); if (!b) return;
    const empty = b.querySelector("p.m"); if (empty) empty.remove();
    const d = document.createElement("div");
    d.className = "bb " + (m.sender_id == ME_ID ? "me" : "them");
    d.innerHTML = esc(m.body) + "<small>" + when(m.created_at) + "</small>";
    b.appendChild(d); b.scrollTop = b.scrollHeight;
  }
  async function onNewMsg(payload) {
    const m = payload && payload.new; if (!m || m.sender_id === ME_ID) return;
    let c = CVS.find(x => x.id === m.conversation_id);
    if (!c) {                                   // a brand new conversation
      try { await loadThreads(); } catch (e) { return; }
      c = CVS.find(x => x.id === m.conversation_id); if (!c) return;
      try { top_(); } catch (e) {}
      if (typeof pane !== "undefined" && pane === "msgs" && !(document.getElementById("mi") || {}).value) pn("msgs");
      return;
    }
    if (c.m.some(x => x.id === m.id)) return;
    c.m.push(m); c.last = m.created_at; c.unread = (c.unread || 0) + 1; UNR++;
    removeTyping();
    if (typeof pane !== "undefined" && pane === "msgs" && CVS[ci] && CVS[ci].id === c.id && document.getElementById("mb")) { appendBubble(m); markRead(c); }
    try { top_(); } catch (e) {}
  }
  let mch = null, mfor = null;
  function subscribeMessages() {
    if (mfor === ME_ID) return;
    if (mch) SB.removeChannel(mch);
    mfor = ME_ID;
    mch = SB.channel("tl-messages-" + ME_ID).on("postgres_changes", {event: "INSERT", schema: "public", table: "messages"}, onNewMsg).subscribe();
  }
  function stopAll() { if (mch) { SB.removeChannel(mch); mch = null; } mfor = null; typingChannel(null); }

  /* ---------- connect it to the page ---------- */
  onDom(() => {
    if (typeof ME_ID === "undefined" || !ME_ID) { stopAll(); return; }
    subscribeMessages();
    const mi = document.getElementById("mi");
    if (mi && typeof CVS !== "undefined" && CVS[ci]) {
      typingChannel(CVS[ci].id);
      if (!mi.dataset.typing) {
        mi.dataset.typing = "1";
        mi.addEventListener("input", () => {
          if (!tch || !tready) return;
          const now = Date.now(); if (now - tlast < 2000) return; tlast = now;
          tch.send({type: "broadcast", event: "typing", payload: {from: ME_ID}});
        });
      }
    } else typingChannel(null);
  });
})();
