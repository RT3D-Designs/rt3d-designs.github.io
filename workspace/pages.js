// The V5 workspace on the GitHub site (2026-12-22): what the shop's scripts do around it, without a cart. Loaded before the
// workspace. It carries over designs saved by the step-by-step designer, opens full screen on a phone, checks a design can be
// made before it gets a code, and copies the code or a link.
"use strict";
(() => {
  const S = window.RT3D_SHOP, $ = id => document.getElementById(id), root = document.documentElement;
  // ---- designs saved here before the workspace: read once, and the old copy is left as it was ----
  const OLD = { "bag-tags": ["rt3d-tag-designer", "rt3d-v2-tags", s => s.tags], bumpers: ["bbz-designer", "rt3d-v2-bumpers", s => s.bumpers], letters: ["rt3d-letter-designer", "rt3d-v2-letters", s => s.w],
    initials: ["rt3d-initial-designer", "rt3d-v2-initials", s => s.kinds ? [s.kind, ...Object.keys(s.kinds)].filter((k, i, a) => s.kinds[k] && a.indexOf(k) === i).flatMap(k => s.kinds[k].items || []) : s.items],
    beads: ["rt3d-bead-designer", "rt3d-v2-beads", s => s.items], magnets: ["rt3d-magnet-designer", "rt3d-v2-magnets", s => s.items], deskplates: ["rt3d-plate-designer", "rt3d-v2-deskplates", s => s.items], ornaments: ["rt3d-ornament-designer", "rt3d-v2-ornaments", s => s.items] }[S.kind];
  const words = t => [t.x, ...(Array.isArray(t.l) ? t.l : []).map(l => l && l.x), ...(Array.isArray(t.t) ? t.t : []).map(l => l && l.x)].some(x => typeof x === "string" && x.trim());
  try {
    const old = !localStorage.getItem(OLD[1]) && JSON.parse(localStorage.getItem(OLD[0]) || "null"), all = old && OLD[2](old);
    if (Array.isArray(all) && all.some(t => t && words(t))) { const items = all.filter(t => t && typeof t === "object").slice(0, S.kind === "bumpers" ? 6 : 10); localStorage.setItem(OLD[1], JSON.stringify({ items, cur: Math.min(old.cur | 0, items.length - 1), orderName: old.orderName || "" })); }
  } catch { }

  let onReview = null, passing = false;
  addEventListener("click", e => { if (onReview && !passing && e.target.closest && e.target.closest("#finish")) { e.preventDefault(); e.stopImmediatePropagation(); onReview(); } }, true);
  addEventListener("submit", e => { if (e.target.id !== "nameForm") return; if ($("orderName").value.trim()) { $("nameErr").textContent = ""; return; } e.preventDefault(); e.stopImmediatePropagation(); $("nameErr").textContent = "Please add your name."; $("orderName").focus(); }, true);

  document.addEventListener("DOMContentLoaded", () => {
    const W = window.RT3D_WS, work = $("work"), hold = $("wsHold"), more = document.querySelector(".rt3d-more"); if (more) more.id = "rt3dMore"; else document.querySelector(".ws-under .see").hidden = true;
    const under = document.querySelector(".ws-under"); if (more && under) { under.after(more); }
    // the workspace fills the screen under the bar, with enough of the page showing below to see there's more
    let wide = 0; const size = () => { if (innerWidth === wide) return; wide = innerWidth; hold.style.height = Math.max(420, Math.min(940, innerHeight - hold.getBoundingClientRect().top - scrollY - (innerWidth < 760 ? 150 : 92))) + "px"; };
    size(); addEventListener("resize", size);
    if (!W) return;   // no 3D here: the page links to the step-by-step designer
    const P = W.P, dlg = $("doneDlg");
    const full = () => root.classList.contains("ws-full"), small = () => matchMedia("(max-width:759px), (pointer:coarse)").matches, btn = $("wsFull");
    function setFull(on, popped) {
      if (on === full()) return; root.classList.toggle("ws-full", on); const w = on ? "Back to the page" : "Full screen"; btn.title = w; btn.setAttribute("aria-label", w);
      if (on) history.pushState({ rt3dWs: 1 }, ""); else if (!popped && history.state && history.state.rt3dWs) history.back();
    }
    btn.onclick = e => { e.stopPropagation(); setFull(!full()); };
    addEventListener("popstate", () => { if (full()) setFull(false, true); });
    if (history.state && history.state.rt3dWs) history.replaceState(null, "");
    work.addEventListener("click", e => { if (small() && !full() && !e.target.closest("#finish,#wsFull,#zoom,#nogl")) setFull(true); });
    addEventListener("wheel", e => { if (!full() && !e.ctrlKey && work.contains(e.target)) e.stopImmediatePropagation(); }, { capture: true, passive: true });
    addEventListener("keydown", e => { if (e.key === "Escape" && full() && !W.sel && !W.field && !document.querySelector("dialog[open]") && !document.body.classList.contains("all") && $("uses").hidden) setFull(false); }, true);

    // ---- Review: everything in the order has its words, and can be made ----
    const wont = document.createElement("div"); let watch = 0, looking = false; wont.id = "wontFit"; wont.hidden = true; wont.setAttribute("role", "alert"); $("words").prepend(wont);
    async function open(i) { if (dlg.open) dlg.close(); if (small()) setFull(true); if (W.cur !== i) W.go(i); for (let n = 0; n < 60 && W.busy; n++) await new Promise(r => setTimeout(r, 50)); }
    async function stop({ i, why }) {
      await open(i); const t = W.items[i], was = JSON.stringify(t); wont.textContent = W.items.length > 1 ? `${window.RT3D_FIT.one} ${i + 1}: ${why}` : why; wont.hidden = false;
      clearInterval(watch); watch = setInterval(() => { if (!dlg.open && W.items[i] === t && JSON.stringify(t) === was) return; clearInterval(watch); wont.hidden = true; }, 300);
    }
    // a big initial needs no name, but it has to print in one piece
    async function wideLetter(t) { const f = DesignCode.FONTS[t.lf]; await document.fonts.load(`${f.weight} 40px "${f.web}"`, t.L).catch(() => { }); return Initials.tooWide({ ...t, lfont: `${f.weight}|${f.web}` }) ? "That letter is too wide to print at this size. Pick a smaller size." : ""; }
    onReview = async () => {
      if (looking) return; looking = true; W.stopTyping();
      try {
        for (const [i, t] of W.items.entries()) {
          if (S.kind === "initials") { const why = await wideLetter(t); if (why) return stop({ i, why }); continue; }
          const m = P.missing(t); if (m && m.field !== "1") {   // an empty second line is fine, as in the shop
           await open(i); W.type(m.field); W.nudge("Type the words first, then review it"); return; }
        }
        const bad = await window.RT3D_FIT.misfit(W.items); if (bad) return stop(bad);
        passing = true; try { $("finish").click(); } finally { passing = false; }
        W.items.forEach((t, i) => { const li = $("sum").children[i], l = P.label(t), d = P.describe(t); if (!d.includes(l)) li.firstChild.textContent = `"${l}", ${d}`; });
        $("sumTotal").textContent = W.items.length > 1 ? `Total: ${P.money(P.total(W.items))}` : ""; $("sumTotal").hidden = W.items.length < 2; $("nameErr").textContent = ""; $("copied").textContent = "";
      } finally { looking = false; }
    };
    $("addMore").onclick = () => { dlg.close(); if (small()) setFull(true); W.addPiece(); }; $("addMore").textContent = P.words.another;
    // ---- the code ----
    const step = $("doneStep"); new MutationObserver(() => { if (!step.hidden) dispatchEvent(new Event("rt3d:code")); }).observe(step, { attributes: true, attributeFilter: ["hidden"] });
    async function copy(text, done) { try { await navigator.clipboard.writeText(text); $("copied").textContent = done; } catch { const r = document.createRange(); $("code").textContent = text; r.selectNodeContents($("code")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); $("copied").textContent = "Selected: press copy on your phone or keyboard."; } }
    let code = ""; addEventListener("rt3d:code", () => { code = $("code").textContent; });
    $("copyCode").onclick = () => copy(code, "Code copied. Paste it in our Facebook Marketplace chat."); $("copyLink").onclick = () => copy(location.href.split("#")[0] + "#" + code, "Link copied.");
  });
})();
