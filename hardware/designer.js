// RT3D made-to-size hardware designer (2026-11-22): the customer types the size of their hole, picks how it fits, the
// pattern or flaps and the colours, sees it in 3D (in a see-through panel, at true scale) with the price, and gets a
// design code (RTH1-) for their order. All the geometry and prices are in hardware.js, which the print page shares.
"use strict";

const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v; else if (k === "style") e.style.cssText = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) e.append(c.nodeType ? c : String(c));
  return e;
};
const svg = html => { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstChild; };
// In the Shopify store each product page (vent grilles, cable pass-throughs) sets RT3D_SHOP.start to the kind it sells:
// the page opens on that kind and keeps its own saved order, so one page's order doesn't follow you to the other.
const SHOP_START = window.RT3D_SHOP && window.RT3D_SHOP.start;
const HW = Hardware, MAX_ITEMS = 20, STORE = "rt3d-hardware-designer" + (SHOP_START ? "-" + SHOP_START : "");
const money = v => "$" + v.toFixed(2);
const state = { items: [], cur: 0, orderName: "", panel: true };
let view = null, steps = null, colourFor = "c", shownKind = "", shownShape = "";
const cur = () => state.items[state.cur];
const colourHex = (list, n) => (list.find(c => c[0] === n) || list[0])[1];

// ---- the little pictures on the tiles ----
const ICONS = {
  slots: `<svg viewBox="0 0 48 48"><rect x="5" y="9" width="38" height="30" rx="4" fill="none" stroke="currentColor" stroke-width="2.6"/><g fill="currentColor"><rect x="10" y="14" width="12" height="3.4" rx="1.7"/><rect x="26" y="14" width="12" height="3.4" rx="1.7"/><rect x="10" y="22.3" width="12" height="3.4" rx="1.7"/><rect x="26" y="22.3" width="12" height="3.4" rx="1.7"/><rect x="10" y="30.6" width="12" height="3.4" rx="1.7"/><rect x="26" y="30.6" width="12" height="3.4" rx="1.7"/></g></svg>`,
  hex: `<svg viewBox="0 0 48 48"><rect x="5" y="9" width="38" height="30" rx="4" fill="none" stroke="currentColor" stroke-width="2.6"/><g fill="currentColor">${[[14, 18], [24, 18], [34, 18], [19, 27], [29, 27], [14, 36 - 0.5], [24, 35.5], [34, 35.5]].filter(([, y]) => y < 33).map(([x, y]) => `<path d="M${x} ${y - 4.2}l3.6 2.1v4.2L${x} ${y + 4.2}l-3.6-2.1v-4.2z"/>`).join("")}</g></svg>`,
  mesh: `<svg viewBox="0 0 48 48"><rect x="5" y="9" width="38" height="30" rx="4" fill="none" stroke="currentColor" stroke-width="2.6"/><g stroke="currentColor" stroke-width="1.1">${[12, 16, 20, 24, 28, 32, 36].map(x => `<path d="M${x} 13v22"/>`).join("")}${[16, 20, 24, 28, 32].map(y => `<path d="M9 ${y}h30"/>`).join("")}</g></svg>`,
  louvre: `<svg viewBox="0 0 48 48"><rect x="5" y="9" width="38" height="30" rx="4" fill="none" stroke="currentColor" stroke-width="2.6"/><g fill="currentColor">${[14, 20, 26, 32].map(y => `<path d="M9 ${y}h30l-3 4H12z"/>`).join("")}</g></svg>`,
  pizza: n => `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="24" cy="24" r="13" fill="currentColor" opacity=".18"/><g stroke="currentColor" stroke-width="1.6">${Array.from({ length: n }, (_, i) => { const a = i * 2 * Math.PI / n; return `<path d="M24 24L${(24 + 13 * Math.cos(a)).toFixed(1)} ${(24 + 13 * Math.sin(a)).toFixed(1)}"/>`; }).join("")}</g></svg>`,
};

// ---- the steps ----
function renderKind() {
  const t = cur();
  document.querySelectorAll("#kinds button").forEach(b => b.classList.toggle("on", b.dataset.v === t.k));
  $("#kindHint").textContent = t.k === "grille"
    ? "A grille for a hole in a cabinet, a door, a wall or a TV unit: rectangle or round, made to your exact cut-out."
    : "A frame with soft rubber flaps cut like pizza slices: cables push through, the flaps close round them and keep dust and bugs out. Great in a window insert panel.";
  $("#nowKind").textContent = t.k === "grille" ? "Vent grille" : "Cable pass-through";
}
function field(label, key, unit, lo, hi) {
  const t = cur(), input = el("input", { type: "number", inputmode: "decimal", min: lo, max: hi, step: "0.5", value: t[key], "aria-label": label });
  input.addEventListener("input", () => { const v = parseFloat(input.value); if (Number.isFinite(v) && v > 0) { cur()[key] = v; changedSoon(); } });
  input.addEventListener("change", () => { const v = parseFloat(input.value); if (!Number.isFinite(v) || v <= 0) input.value = cur()[key]; changed(); });
  return el("label", { class: "field", "data-k": key }, el("span", {}, label), el("span", { class: "box" }, input, el("em", {}, unit)));
}
function renderSize(force) {
  const t = cur(), list = t.k === "grille" ? HW.GRILLE.shapes : HW.PASS.shapes;
  $("#shapes").replaceChildren(...Object.entries(list).map(([k, n]) => el("button", { type: "button", class: k === t.sh ? "on" : "", onclick: () => { t.sh = k; changed(); } }, n)));
  if (force || shownKind !== t.k || shownShape !== t.sh || !$("#dims").children.length) {
    const L = HW.LIMITS[t.k];
    $("#dims").replaceChildren(...(t.sh === "round" ? [field("Hole across", "d", "mm", L.min, L.max)]
      : t.sh === "square" ? [field("Hole side", "w", "mm", L.min, L.max)]
      : [field("Hole width", "w", "mm", L.min, L.max), field("Hole height", "h", "mm", L.min, L.max)]));
    shownKind = t.k; shownShape = t.sh;
  }
  const s = t.k === "grille" ? HW.grilleSizes(t) : HW.passSizes(t);
  $("#sizeHint").textContent = t.k === "grille"
    ? `Measure the hole you've cut (or will cut), not the grille. The grille comes ${HW.mm(t.mt === "screw" ? 15 : 10)} mm bigger all round: ${HW.mm(s.W)} × ${HW.mm(s.H)} mm.${HW.isXXL(t) ? ` That's bigger than our printer, so it comes in ${HW.xxlPieces(t).length} pieces that glue together with the keys we include, with a solid bar over each join.` : t.sh !== "round" && t.mt === "push" ? ` Holes up to ${HW.LIMITS.grille.max} mm: bigger ones come in pieces that glue together.` : ""}`
    : `Measure the hole in the panel. The frame's lip comes 8 mm bigger all round: ${HW.mm(s.W)} × ${HW.mm(s.H)} mm. The opening for cables is ${HW.mm(s.open[0])}${t.sh === "round" ? "" : " × " + HW.mm(s.open[1])} mm.`;
  $("#nowSize").textContent = t.sh === "round" ? `Ø${HW.mm(t.d)} mm` : t.sh === "square" ? `${HW.mm(t.w)} × ${HW.mm(t.w)} mm` : `${HW.mm(t.w)} × ${HW.mm(t.h)} mm`;
}
function renderFit() {
  const t = cur(), g = t.k === "grille", key = g ? "mt" : "fx";
  const opts = g ? [["push", "Push-in", "barbed legs grip the hole"], ["screw", "Screw-on", "4 countersunk holes"]]
    : [["ring", "Clamp ring", "for windows and thin panels"], ["push", "Push-in", "barbed sleeve, 8 mm+ panels"]];
  $("#fixing").replaceChildren(...opts.map(([k, n, s]) => el("button", { type: "button", class: t[key] === k ? "on" : "", onclick: () => { t[key] = k; changed(); } }, n, el("small", {}, s))));
  $("#fixHint").textContent = g
    ? (t.mt === "push" ? "Push it into the hole and the barbs on the legs bite into the sides. No screws, and it pulls out again with a flat screwdriver." : "Sits on the surface over the hole, held by four 4 mm countersunk screws (not included). Best on thin panels, plaster and metal.")
    : (t.fx === "ring" ? "The sleeve goes through the panel and a ring presses on from the back, clamping it. Works on glass-thin window insert panels, acrylic and fly-screen boards." : "Push it into the hole and the barbs on the sleeve grip the sides. For desks, cabinets and walls 8 mm or thicker.");
  const needPanel = g ? t.mt === "push" : true;
  if (needPanel && !$("#panelBox [data-k=pn]")) $("#panelBox").replaceChildren(field("Panel thickness", "pn", "mm", 1, 40));
  if (!needPanel) $("#panelBox").replaceChildren();
  $("#nowFit").textContent = (g ? HW.GRILLE.mounts[t.mt] : HW.PASS.fixings[t.fx]) + (needPanel ? `, ${HW.mm(t.pn)} mm panel` : "");
}
function renderLook() {
  const t = cur();
  if (t.k === "grille") {
    $("#lookTitle").textContent = "Pattern";
    const pats = Object.entries(HW.GRILLE.patterns).filter(([k]) => !(k === "louvre" && t.sh === "round"));
    if (t.sh === "round" && t.pt === "louvre") t.pt = "slots";
    const extra = HW.PRICES.grilleExtra;
    $("#looks").replaceChildren(...pats.map(([k, n]) => el("button", { type: "button", class: k === t.pt ? "on" : "", onclick: () => { t.pt = k; changed(); } }, svg(ICONS[k]), el("span", {}, n), el("small", {}, extra[k] ? `+${money(extra[k])}` : "included"))));
    $("#layerBox").replaceChildren();
    $("#lookHint").textContent = HW.GRILLE.hints[t.pt] + (t.sh === "round" ? " (Louvres come on rectangle grilles only.)" : "");
    $("#nowLook").textContent = HW.GRILLE.patterns[t.pt];
  } else {
    $("#lookTitle").textContent = "Flaps";
    $("#looks").replaceChildren(...HW.PASS.slices.map(n => el("button", { type: "button", class: n === t.n ? "on" : "", onclick: () => { t.n = n; changed(); } }, svg(ICONS.pizza(n)), el("span", {}, `${n} slices`), el("small", {}, n <= 6 ? "thick cables" : n >= 16 ? "lots of thin ones" : n === 8 ? "most jobs" : "a few cables"))));
    $("#layerBox").replaceChildren(el("div", { class: "seg layer-row" },
      el("button", { type: "button", class: t.dl ? "" : "on", onclick: () => { t.dl = 0; changed(); } }, "One layer", el("small", {}, "keeps out dust")),
      el("button", { type: "button", class: t.dl ? "on" : "", onclick: () => { t.dl = 1; changed(); } }, "Two layers", el("small", {}, HW.PRICES.passExtra.double ? `bug-proof, +${money(HW.PRICES.passExtra.double)}` : "bug-proof"))));
    $("#lookHint").textContent = "The flaps are flexible TPU. Fewer slices suit one thick cable (a hose, a power board plug), more slices hug lots of thin ones. Two layers sit one behind the other with the cuts turned, so there's no gap straight through.";
    $("#nowLook").textContent = `${t.n} slices${t.dl ? ", 2 layers" : ""}`;
  }
}
function renderColour() {
  const t = cur(), g = t.k === "grille";
  if (g) colourFor = "c";
  $("#colourFor").hidden = g;
  if (!g) $("#colourFor").replaceChildren(
    el("button", { type: "button", class: colourFor === "c" ? "on" : "", onclick: () => { colourFor = "c"; render(); } }, el("i", { class: "dot", style: `background:${colourHex(HW.PETG, t.c)}` }), "Frame", el("small", {}, t.c)),
    el("button", { type: "button", class: colourFor === "t" ? "on" : "", onclick: () => { colourFor = "t"; render(); } }, el("i", { class: "dot", style: `background:${colourHex(HW.TPU, t.t)}` }), "Flaps", el("small", {}, t.t)));
  const list = colourFor === "t" ? HW.TPU : HW.PETG;
  $("#colours").replaceChildren(...list.map(([n, hex]) => el("button", { type: "button", class: (n === "Translucent" ? "trans " : "") + (n === t[colourFor] ? "on" : ""), title: n, "aria-label": n, style: `background-color:${hex}`, onclick: () => { t[colourFor] = n; changed(); } })));
  $("#colourHint").textContent = colourFor === "t" ? "The flaps are soft TPU, so they bend round cables and spring back." : "Printed in PETG: tough, heat-safe in a cabinet and fine in the sun.";
  $("#nowColour").textContent = g ? t.c : `${t.c} / ${t.t}`;
}
const itemTotal = t => HW.price(t).each * (t.q || 1);
function renderOrder() {
  const t = cur();
  $("#qty").textContent = t.q || 1;
  $("#orderList").replaceChildren(...state.items.map((x, i) => el("div", { class: "order-row" + (i === state.cur ? " on" : ""), role: "button", tabindex: 0, onclick: () => { state.cur = i; changed(true); steps.open("stepSize"); } },
    el("i", { style: `background:${colourHex(HW.PETG, x.c)}` }),
    el("span", {}, el("b", {}, `${i + 1}. ${x.k === "grille" ? "Vent grille" : "Cable pass-through"}`), el("small", {}, HW.describe(x))),
    el("span", { class: "price" }, money(itemTotal(x))),
    state.items.length > 1 ? el("button", { type: "button", class: "edit", "aria-label": "Remove", onclick: e => { e.stopPropagation(); state.items.splice(i, 1); state.cur = Math.min(state.cur, state.items.length - 1); changed(true); toast("Removed"); } }, "Remove") : el("span", { class: "edit" }, i === state.cur ? "Editing" : "Edit"))));
  const n = state.items.reduce((a, x) => a + (x.q || 1), 0);
  $("#orderCount").textContent = `${n} item${n > 1 ? "s" : ""}`;
  $("#barSum").replaceChildren(el("b", {}, money(state.items.reduce((a, x) => a + itemTotal(x), 0))), ` · ${n} item${n > 1 ? "s" : ""}, made to size`);
}

// ---- the 3D view ----
function draw3d() {
  const t = cur(), ps = HW.parts(t, { show: true }), probs = HW.problems(t);
  const s = t.k === "grille" ? HW.grilleSizes(t) : HW.passSizes(t), p = HW.price(t);
  const depth = HW.bounds(HW.merge(...ps.map(x => x.mesh))).size[2];
  $("#meta").replaceChildren(
    el("b", {}, money(p.each)), " each · ",
    t.k === "grille" ? `grille ${HW.mm(s.W)} × ${HW.mm(s.H)} mm, ${HW.mm(depth)} mm deep` : `lip ${HW.mm(s.W)} × ${HW.mm(s.H)} mm, ${HW.mm(depth)} mm deep`,
    ` · ${ps.length} part${ps.length > 1 ? "s" : ""}`);
  $("#warn").hidden = !probs.length; $("#warn").textContent = probs.join(" ");
  const panelBad = probs.some(x => /panel/i.test(x)), sizeBad = probs.some(x => !/panel/i.test(x));
  document.querySelectorAll(".field").forEach(f => f.classList.toggle("bad", f.dataset.k === "pn" ? panelBad : sizeBad));
  if (!view) return;
  const list = ps.map(x => ({ mesh: x.mesh, color: colourHex(x.mat === "TPU" ? HW.TPU : HW.PETG, x.colour), gloss: x.mat === "TPU" ? 0.12 : 0.4, alpha: x.mat === "TPU" && x.colour === "Translucent" ? 0.8 : 1 }));
  if (state.panel) list.push({ mesh: HW.panel(t), color: "#b9c4d2", alpha: 0.28, gloss: 0.6 });
  // true scale: frame the view for the biggest size in this product's range band, so small parts look small
  const big = Math.max(s.W, s.H), fit = big <= 90 ? 115 : big <= 170 ? 190 : big <= 240 ? 260 : big <= 320 ? 340 : big <= 460 ? 480 : 640;   // XXL (2026-12-01): up to 600
  view.set(list, fit, [0, 0, depth / 2]);
}

// ---- changes ----
let soon = 0;
function changedSoon() { clearTimeout(soon); soon = setTimeout(() => changed(), 180); }
function render(forceDims) { renderKind(); renderSize(forceDims); renderFit(); renderLook(); renderColour(); renderOrder(); }
function changed(forceDims) { render(forceDims); draw3d(); save(); }
function newItem(k, like) {
  const t = HW.clean({ ...HW.DEFAULTS[k] });
  if (like && like.k === k) Object.assign(t, HW.clean({ ...like, q: 1 }));
  return t;
}
function add(k) {
  if (state.items.length >= MAX_ITEMS) return;
  state.items.push(newItem(k, [...state.items].reverse().find(x => x.k === k)));
  state.cur = state.items.length - 1; changed(true);
  steps.open("stepSize");
  toast(`${k === "grille" ? "Vent grille" : "Cable pass-through"} added: type its size`);
}

// ---- codes ----
const summary = () => state.items.map((t, i) => `${state.items.length > 1 ? i + 1 + ". " : ""}${HW.describe(t)}`).join(" | ");
function askName() {
  const bad = state.items.findIndex(t => HW.problems(t).length);
  if (bad >= 0) { state.cur = bad; changed(true); steps.open("stepSize"); toast(`Item ${bad + 1}: ${HW.problems(cur())[0]}`); return; }
  $("#orderName").value = state.orderName || ""; $("#nameErr").textContent = "";
  $("#nameSummary").textContent = `Your order: ${summary()}`;
  $("#nameDlg").showModal(); $("#orderName").focus();
}
function nameDone() {
  const v = $("#orderName").value.trim();
  if (!v) { $("#nameErr").textContent = "Please add your name."; $("#orderName").focus(); return; }
  state.orderName = v; save(); $("#nameDlg").close(); showCode();
}
function showCode() {
  const code = HW.encode({ n: state.orderName, o: state.items });
  $("#codeText").textContent = code;
  $("#codeSummary").textContent = `Order for ${state.orderName}: ${summary()}`;
  history.replaceState(null, "", "#" + code);
  $("#codeDlg").showModal();
}
async function copy(text, msg) {
  try { await navigator.clipboard.writeText(text); toast(msg); }
  catch { const r = document.createRange(); r.selectNodeContents($("#codeText")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast("Selected: press copy on your keyboard"); }
}
function openCode(text) {
  const d = HW.decode(text);
  state.items = d.o.slice(0, MAX_ITEMS); state.cur = 0;
  if (d.n) state.orderName = d.n;
  changed(true);
}
let toastTimer = 0;
function toast(t) { const x = $("#toast"); x.textContent = t; x.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => x.hidden = true, 2600); }
function save() { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { } }

function init() {
  steps = Picker.steps();
  try { view = HW3D.create($("#view")); } catch (e) { console.error(e); }
  if (!view) { $("#warn").hidden = false; $("#warn").textContent = "Your browser can't show 3D, but you can still make your code."; }
  let loaded = false;
  if (location.hash.includes("RTH1-")) { try { openCode(decodeURIComponent(location.hash)); loaded = true; } catch { } }
  if (!loaded) {
    try { const s = JSON.parse(localStorage.getItem(STORE) || "null"); if (s && Array.isArray(s.items) && s.items.length) { state.items = s.items.slice(0, MAX_ITEMS).map(HW.clean); state.cur = Math.min(Math.max(s.cur | 0, 0), state.items.length - 1); state.orderName = s.orderName || ""; state.panel = s.panel !== false; } } catch { }
    // ?make=pass (or #pass) opens on the pass-through, for links from the store
    if (!state.items.length) state.items = [newItem(SHOP_START || (/pass/.test(location.search + location.hash) ? "pass" : "grille"))];
  }
  document.querySelectorAll("#kinds button").forEach(b => b.onclick = () => {
    const t = cur(); if (t.k === b.dataset.v) return;
    state.items[state.cur] = newItem(b.dataset.v, state.items.find(x => x.k === b.dataset.v)); state.items[state.cur].q = 1; changed(true);
  });
  $("#panelBtn").onclick = () => { state.panel = !state.panel; $("#panelBtn").classList.toggle("on", state.panel); $("#panelBtn").setAttribute("aria-pressed", state.panel); draw3d(); save(); };
  $("#panelBtn").classList.toggle("on", state.panel);
  document.querySelectorAll("[data-view]").forEach(b => b.onclick = () => view && view.view(b.dataset.view));
  $("#qMinus").onclick = () => { cur().q = Math.max(1, (cur().q || 1) - 1); changed(); };
  $("#qPlus").onclick = () => { cur().q = Math.min(20, (cur().q || 1) + 1); changed(); };
  $("#addGrille").onclick = () => add("grille");
  $("#addPass").onclick = () => add("pass");
  $("#getCode").onclick = askName;
  $("#nameOk").onclick = nameDone;
  $("#nameBack").onclick = () => $("#nameDlg").close();
  $("#orderName").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); nameDone(); } });
  $("#copyCode").onclick = () => copy($("#codeText").textContent, "Code copied");
  $("#copyLink").onclick = () => copy(location.href.split("#")[0] + "#" + $("#codeText").textContent, "Link copied");
  $("#closeCode").onclick = () => $("#codeDlg").close();
  $("#openCode").onclick = () => { $("#loadText").value = ""; $("#loadErr").textContent = ""; $("#loadDlg").showModal(); $("#loadText").focus(); };
  $("#loadCancel").onclick = () => $("#loadDlg").close();
  $("#loadOk").onclick = () => { try { openCode($("#loadText").value); $("#loadDlg").close(); toast("Design opened"); } catch (e) { $("#loadErr").textContent = "Can't open that: " + e.message; } };
  changed(true);
}
init();
