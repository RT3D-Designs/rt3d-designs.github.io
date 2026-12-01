// RT3D initials customer designer (2026-11-16). Buyers pick one big letter and a name to go across it, each with its own
// font and colour, move and size the name, see it standing in 3D, and get a design code (RTI1-, initials.js).
// Built on the bag tag designer: the same steps, dropdowns, 3D view and fonts (code.js), with web fonts on screen.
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
const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const F = DesignCode.FONTS;
const MAX_ITEMS = 10, MAX_CHARS = 30;
const SIZE_NAMES = { S: "Small", M: "Medium", L: "Large" };
const SLIDERS = ["ns", "px", "py", "a"];

let data = null, view = null, steps = null, colourFor = "lc";
// the big letter's fonts: everything but the scripts and handwriting
const LETTER_F = Object.fromEntries(Object.entries(F).filter(([, f]) => Initials.letterFont(f)));   // colourFor: which part the colours apply to, lc the letter or k the name
const state = { items: [], cur: 0 };
const cur = () => state.items[state.cur];
const colourOf = name => data.colours.find(c => c[0] === name) || data.colours[0];
const pick = (...names) => names.find(n => data.colours.some(c => c[0] === n)) || data.colours[0][0];

function newItem(from) {
  if (from) return JSON.parse(JSON.stringify(from));
  return { L: "A", lf: "alfa", lc: pick("Baby Blue", "Blue"), x: "", f: "pacifico", k: pick("White", "Lumi White"), bc: pick("Navy", "Charcoal", "Black"), z: "M", m: "w", hang: false, t: "", ...Initials.DEFAULTS };
}
const fontOf = key => `${F[key].weight}|${F[key].web}`;
// the shape maker's design (web fonts stand in for the real ones here)
const engineItem = t => ({ ...t, lfont: fontOf(t.lf), font: fontOf(t.f), plate: Initials.backing(t) });
const label = t => t.x.trim() ? `${t.L} · ${t.x.trim()}` : `Letter ${t.L}`;
const describe = t => `${t.L} in ${F[t.lf].label}${Initials.textureOf(t) ? ", knit" : ""}, ${t.lc} · ${t.x.trim() ? `name in ${F[t.f].label}, ${t.k}${Initials.backing(t) ? `, on a ${t.bc} backing` : ""}` : "no name"} · ${SIZE_NAMES[t.z]} ${Initials.SIZES[t.z] / 10} cm${t.m === "s" ? " · on a table stand" : t.m === "c" ? " · cake topper with spikes" : t.hang ? " · keyhole slots" : ""}`;
const placeWords = t => {
  const side = Math.abs(t.px) < 4 ? "" : t.px > 0 ? "right" : "left", high = Math.abs(t.py) < 4 ? "" : t.py > 0 ? "high" : "low";
  return [[high, side].filter(Boolean).join(" and ") || "Middle", t.a ? `tilted ${Math.abs(t.a)}°` : ""].filter(Boolean).join(", ");
};
const sliderWords = {
  ns: v => `${Math.round(Initials.SIZES[cur().z] * v / 100)} mm tall`,
  px: v => Math.abs(v) < 1 ? "Centred" : `${Math.abs(v)}% ${v > 0 ? "right" : "left"}`,
  py: v => Math.abs(v) < 1 ? "Centred" : `${Math.abs(v)}% ${v > 0 ? "up" : "down"}`,
  a: v => v ? `${Math.abs(v)}° ${v > 0 ? "up" : "down"}` : "Level",
};

// ---- drawing the controls ----
function render() {
  const t = cur();
  const remove = i => { state.items.splice(i, 1); state.cur = Math.min(state.cur, state.items.length - 1); changed(); };
  $("#tabs").replaceChildren(...[...state.items.map((x, i) => el("button", { type: "button", class: "tab" + (i === state.cur ? " on" : ""), onclick: () => { state.cur = i; changed(); } },
    el("i", { style: `background:${colourOf(x.lc)[1]}` }), label(x),
    state.items.length > 1 ? el("span", { class: "x", role: "button", tabindex: "0", "aria-label": "Remove this letter", onclick: e => { e.stopPropagation(); remove(i); } }, "×") : null)),
    state.items.length < MAX_ITEMS ? el("button", { type: "button", class: "tab add", onclick: addItem }, "+ Add letter") : null].filter(Boolean));
  $("#orderCount").textContent = `${state.items.length} letter${state.items.length > 1 ? "s" : ""}`;
  $("#orderList").replaceChildren(...state.items.map((x, i) => el("button", { type: "button", class: "order-row" + (i === state.cur ? " on" : ""), onclick: () => { state.cur = i; changed(); steps.open("stepLetter"); } },
    el("i", { style: `background:${colourOf(x.lc)[1]}` }),
    el("span", {}, el("b", {}, `${i + 1}. ${label(x)}`), el("small", {}, describe(x))),
    el("span", { class: "edit" }, i === state.cur ? "Editing" : "Edit"))));
  $("#addItem2").hidden = state.items.length >= MAX_ITEMS;
  $("#letterCard").replaceChildren(letterCard(t));
  $("#nameCard").replaceChildren(nameCard(t));
  const backed = Initials.backing(t);
  $("#c3Btn").hidden = !backed; if (!backed && colourFor === "bc") colourFor = "lc";
  $("#c3Name").textContent = t.bc; $("#c3Dot").style.background = colourOf(t.bc)[1];
  for (const k of SLIDERS) { $("#" + k).value = t[k]; $("#" + k + "Out").textContent = sliderWords[k](t[k]); }
  document.querySelectorAll("#size button").forEach(x => { x.classList.toggle("on", x.dataset.v === t.z); x.querySelector("small").textContent = `${Initials.SIZES[x.dataset.v] / 10} cm tall`; });
  document.querySelectorAll("#hang button").forEach(x => x.classList.toggle("on", (x.dataset.v === "1") === !!t.hang));
  document.querySelectorAll("#mount button").forEach(x => x.classList.toggle("on", x.dataset.v === Initials.mountOf(t)));
  // finish (2026-11-24): smooth or knit; knit isn't offered on cake toppers
  const fin = $("#finishBox");
  if (fin) { fin.hidden = Initials.mountOf(t) === "c"; document.querySelectorAll("#finish button").forEach(x => x.classList.toggle("on", x.dataset.v === Initials.textureOf(t))); }
  $("#hangBox").hidden = Initials.mountOf(t) !== "w";
  $("#mountHint").textContent = { w: "Hangs on the wall: with keyhole slots for screws, or flat-backed for Command strips.",
    s: "Comes with a base it stands in, for tables, shelves and wedding table numbers. Even round shapes like 0, 3 and 8 stand up.",
    c: `Comes with ${"spikes"} underneath to push into the cake. Small or Medium suits most cakes.` }[Initials.mountOf(t)];
  $("#c1Name").textContent = t.lc; $("#c2Name").textContent = t.k;
  $("#c1Dot").style.background = colourOf(t.lc)[1]; $("#c2Dot").style.background = colourOf(t.k)[1];
  document.querySelectorAll("#colourFor button").forEach(x => x.classList.toggle("on", x.dataset.v === colourFor));
  $("#colours").replaceChildren(...data.colours.map(([n, hex, tr]) => el("button", { type: "button", class: (tr ? "trans " : "") + (n === t[colourFor] ? "on" : ""), title: n, "aria-label": n, style: `background-color:${hex}`, onclick: () => { t[colourFor] = n; changed(); } })));
  $("#nowSize").textContent = `${SIZE_NAMES[t.z]}, ${Initials.SIZES[t.z] / 10} cm`;
  refreshLabels();
}
const onPhone = () => matchMedia("(pointer: coarse)").matches;

// step 1: any one character (a letter, a number, &…), its font, and A to Z to tap
function letterCard(t) {
  const fonts = Picker.fonts({ groups: Picker.groupsOf(LETTER_F), value: t.lf, sample: () => t.L, onPick: k => { t.lf = k; changed(); }, label: "Letter font" });
  const quick = el("div", { class: "quick", role: "group", "aria-label": "Pick a letter" });
  const mark = () => quick.querySelectorAll("button").forEach(b => b.classList.toggle("on", b.textContent === t.L));
  const set = ch => { t.L = ch; input.value = ch; mark(); changed(true); fonts.refresh(); };
  // typing replaces the letter with the newest character typed
  const input = el("input", { type: "text", value: t.L, maxlength: 4, autocomplete: "off", autocapitalize: "characters", "aria-label": "The big letter or number",
    onfocus: e => e.target.select(),
    oninput: e => { const v = e.target.value.trim(), num = v.match(/\d+$/), chars = [...v], ch = num ? num[0].slice(-2) : chars[chars.length - 1]; if (ch) set(ch.toUpperCase()); },
    onblur: e => { e.target.value = t.L; } });
  quick.append(...[..."ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"].map(ch => el("button", { type: "button", class: /\d/.test(ch) ? "digit" : "", onclick: () => set(ch) }, ch)));
  mark();
  return el("div", {}, el("div", { class: "letter-row" }, input, fonts.root), quick,
    el("p", { class: "hint", style: "margin:8px 0 0" }, "Tap a letter or number, or type a number up to 99 (like 21 or 50) in the box. Numbers make lovely cake and table toppers."));
}

// The name's fonts: the scripts that join up come first, since they sit straight on the letter; every other font is
// separate letters, which come on a backing (Initials.backing), and their group names say so.
const NAME_GROUPS = (() => {
  const all = Object.entries(F).map(([key, f]) => ({ key, ...f })), joined = all.filter(f => Initials.JOINED.includes(f.key));
  const rest = new Map();
  for (const f of all) if (!Initials.JOINED.includes(f.key)) { const g = (f.group === "Script and handwritten" ? "Handwritten" : f.group) + ": on a backing"; if (!rest.has(g)) rest.set(g, []); rest.get(g).push(f); }
  return [["Joined-up script: no backing for a single name", joined], ...rest];
})();
const nameHint = t => !t.x.trim() ? "Leave it empty for the letter on its own."
  : !Initials.backing(t) ? "This script joins up, so the name sits straight on the letter, all in one piece. The dots on an i or j are left off so nothing comes loose."
  : Initials.JOINED.includes(t.f) ? `A name with a space or an icon can't join up by itself, so it comes on a backing about ${Initials.PLATE} mm thick, in a colour you pick.`
  : `This font's letters are separate, so the name comes on a backing about ${Initials.PLATE} mm thick, in a colour you pick, to hold it together. Choose a joined-up script to go without.`;
// step 2: the name, its font, and icons
function nameCard(t) {
  const input = el("input", { type: "text", value: t.x, maxlength: MAX_CHARS, placeholder: "Type a name", autocomplete: "off", autocapitalize: "words", "aria-label": "The name",
    oninput: e => { t.x = e.target.value; changed(true); fonts.refresh(); } });
  let caret = null;
  for (const ev of ["keyup", "click", "input"]) input.addEventListener(ev, () => { caret = input.selectionStart; });
  const insert = ch => {
    const p = caret ?? input.value.length;
    if ((input.value + ch).length > MAX_CHARS + 4) return;
    t.x = input.value.slice(0, p) + ch + input.value.slice(p); input.value = t.x; caret = p + ch.length;
    changed(true); fonts.refresh();
    if (!onPhone()) { input.focus(); input.setSelectionRange(p + ch.length, p + ch.length); }
    toast("Icon added");
  };
  const fonts = Picker.fonts({ groups: NAME_GROUPS, value: t.f, sample: () => (t.x.trim() || "Name").slice(0, 14), onPick: k => { t.f = k; changed(); }, label: "Name font" });
  const icons = Picker.icons({ onPick: e => insert(e.ch) });
  return el("div", { class: "line" }, input, el("div", { class: "pick-pair" }, fonts.root, icons.root),
    el("p", { class: "hint", id: "nameHint", style: "margin:8px 0 0" }, nameHint(t)));
}

// ---- preview ----
let timer = 0;
function changed(quiet) {
  save();
  if (!quiet) render(); else refreshLabels();
  clearTimeout(timer); timer = setTimeout(draw, quiet ? 90 : 0);
}
// typing and sliding only update the names and summaries, so the box or slider in use keeps the focus
function refreshLabels() {
  const i = state.cur, t = cur(), name = label(t), tab = $("#tabs").children[i], row = $("#orderList").children[i];
  if (tab) { const n = [...tab.childNodes].find(c => c.nodeType === 3); if (n) n.textContent = name; }
  if (row) { row.querySelector("b").textContent = `${i + 1}. ${name}`; row.querySelector("small").textContent = describe(t); }
  $("#nowLetter").textContent = `${t.L}, ${F[t.lf].label}`;
  $("#nowName").textContent = t.x.trim() ? `${t.x.trim()}, ${F[t.f].label}` : "No name";
  $("#nowPlace").textContent = placeWords(t);
  const hint = $("#nameHint"); if (hint) hint.textContent = nameHint(t);
  $("#nowColour").textContent = [t.lc, t.k, Initials.backing(t) ? t.bc : ""].filter(Boolean).join(", ");
  for (const k of SLIDERS) $("#" + k + "Out").textContent = sliderWords[k](t[k]);
  $("#barSum").replaceChildren(el("b", {}, name), `${state.items.length} letter${state.items.length > 1 ? "s" : ""} in this order`);
}
// The parts are made lying flat (as they print); the view stands the letter up, facing the camera, at its true size
// against a camera that never moves, so a Large letter fills the view and a Small one stands half as tall (2026-11-17:
// scaling every size to the same height made the size buttons look as if they did nothing).
const VIEW_H = 100, VIEW_S = VIEW_H / Initials.SIZES.L;
function stand(mesh, h) {
  if (!mesh) return null;
  const s = VIEW_S, v = mesh.verts, out = new Array(v.length);
  for (let i = 0; i < v.length; i += 3) { out[i] = v[i] * s; out[i + 1] = -v[i + 2] * s; out[i + 2] = (v[i + 1] + h / 2) * s; }
  return { verts: out, tris: mesh.tris };
}
let drawing = false, drawAgain = false;
async function draw() {
  if (drawing) { drawAgain = true; return; }
  drawing = true;
  try {
    const t = cur();
    await Promise.all([[t.lf, t.L], [t.f, t.x || "A"]].map(([k, text]) => document.fonts.load(`${F[k].weight} 40px "${F[k].web}"`, text).catch(() => {})));
    const p = Initials.parts(engineItem(t));
    $("#meta").textContent = `About ${Math.round(p.h)} mm tall, ${Math.round(p.w)} mm wide and ${Math.round(p.depth)} mm thick`;
    $("#warn").hidden = !p.warn.length; $("#warn").textContent = p.warn[0] || "";
    if (view && p.back) {
      view.setBase(Tags.soup(stand(p.back, p.h)), { H: p.h * VIEW_S, R: 84, outerAt: () => 1e9, bandLo: 0, bandHi: 0 });
      view.setScene({ color: hexRgb(colourOf(t.lc)[1]), color2: hexRgb(colourOf(t.lc)[1]), mode: 0, wall: null, floor: null, part: stand(p.front, p.h), partKind: 2, partColor: hexRgb(colourOf(t.k)[1]), more: [{ mesh: stand(p.plate, p.h), color: hexRgb(colourOf(t.bc)[1]) }, { mesh: stand(p.stand, p.h), color: hexRgb(colourOf(t.lc)[1]) }, { mesh: stand(p.spikes, p.h), color: hexRgb(colourOf(t.lc)[1]) }], sink: 0 });
    }
  } catch (e) { console.error(e); }
  finally { drawing = false; if (drawAgain) { drawAgain = false; draw(); } }
}

// another letter for the same order: same fonts, colours and placing as the one on screen, with the name left to type
function addItem() {
  if (state.items.length >= MAX_ITEMS) return;
  const t = newItem(cur()); t.x = "";
  state.items.push(t); state.cur = state.items.length - 1; changed();
  steps.open("stepLetter");
  toast(`Letter ${state.items.length} added: design it now`);
}

// ---- codes ----
const designNow = () => ({ n: state.orderName || "", i: state.items });
const summary = () => state.items.map((t, i) => `${state.items.length > 1 ? i + 1 + ". " : ""}${describe(t)}${t.x.trim() ? ` ("${t.x.trim()}")` : ""}`).join(" | ");
// "Get my design code" first asks who the order is for (it goes in the code)
function askName() {
  $("#orderName").value = state.orderName || ""; $("#nameErr").textContent = "";
  $("#nameSummary").textContent = `Your order: ${state.items.length} letter${state.items.length > 1 ? "s" : ""}. ${summary()}`;
  $("#nameDlg").showModal(); $("#orderName").focus();
}
function nameDone() {
  const v = $("#orderName").value.trim();
  if (!v) { $("#nameErr").textContent = "Please add your name or eBay username."; $("#orderName").focus(); return; }
  state.orderName = v; save(); $("#nameDlg").close(); showCode();
}
async function showCode() {
  $("#ebayNote").hidden = true;
  const code = await Initials.encode(designNow(), F);
  $("#codeText").textContent = code;
  $("#codeSummary").textContent = `Order for ${state.orderName}: ${summary()}`;
  history.replaceState(null, "", "#" + code);
  $("#codeDlg").showModal();
}
async function copy(text, msg) {
  try { await navigator.clipboard.writeText(text); toast(msg); return true; }
  catch { const r = document.createRange(); r.selectNodeContents($("#codeText")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast("Selected: press copy on your keyboard"); return false; }
}
async function ebayCopy() {
  const ok = await copy($("#codeText").textContent, "Code copied, paste it in the Note to Seller at checkout");
  const n = $("#ebayNote");
  n.replaceChildren(ok ? "Code copied, paste it in the " : "Copy the highlighted code, then paste it in the ", el("b", {}, "Note to Seller"), " at checkout");
  n.hidden = false;
}
const known = n => data.colours.some(c => c[0] === n);
const tidy = t => { const o = Initials.clean(t, F); if (!known(o.lc)) o.lc = pick("Baby Blue", "Blue"); if (!known(o.k)) o.k = pick("White", "Lumi White"); if (!known(o.bc)) o.bc = pick("Navy", "Charcoal", "Black"); return o; };
async function openCode(text) {
  const d = await Initials.decode(text, F);
  state.items = d.i.slice(0, MAX_ITEMS).map(tidy);
  state.cur = 0;
  if (d.n) state.orderName = d.n;
  changed();
}

let toastTimer = 0;
function toast(t) { const x = $("#toast"); x.textContent = t; x.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => x.hidden = true, 2600); }
function save() { try { localStorage.setItem("rt3d-initial-designer", JSON.stringify(state)); } catch { } }

async function init() {
  data = await (await fetch("data.json", { cache: "no-cache" })).json();
  await Picker.loadFonts(Object.values(F));
  steps = Picker.steps();
  document.querySelectorAll("#colourFor button").forEach(x => x.onclick = () => { colourFor = x.dataset.v; render(); });
  view = View3D.create($("#view"), { yaw: 0.32, pitch: 0.14 });
  if (!view) { $("#warn").hidden = false; $("#warn").textContent = "Your browser can't show 3D, but you can still make your code."; }
  // a code in the link (#RTI1-…) wins; otherwise carry on from last time
  let loaded = false;
  if (location.hash.includes("RTI")) { try { await openCode(decodeURIComponent(location.hash)); loaded = true; } catch { } }
  if (!loaded) {
    try { const s = JSON.parse(localStorage.getItem("rt3d-initial-designer") || "null"); if (s && Array.isArray(s.items)) { state.items = s.items.slice(0, MAX_ITEMS).map(tidy); state.cur = s.cur | 0; state.orderName = s.orderName; } } catch { }
    if (!state.items.length) state.items = [{ ...newItem(), x: "Alexandru" }];
    state.cur = Math.min(Math.max(state.cur, 0), state.items.length - 1);
  }
  document.querySelectorAll("#size button").forEach(x => x.onclick = () => { cur().z = x.dataset.v; changed(); });
  document.querySelectorAll("#hang button").forEach(x => x.onclick = () => { cur().hang = x.dataset.v === "1"; changed(); });
  document.querySelectorAll("#mount button").forEach(x => x.onclick = () => { cur().m = x.dataset.v; changed(); });
  document.querySelectorAll("#finish button").forEach(x => x.onclick = () => { cur().t = x.dataset.v; changed(); });
  for (const k of SLIDERS) {
    const s = $("#" + k); [s.min, s.max] = Initials.LIMITS[k];
    s.oninput = () => { cur()[k] = +s.value; changed(true); };
  }
  $("#recentre").onclick = () => { Object.assign(cur(), { px: 0, py: 0, a: 0 }); changed(); };
  $("#addItem2").onclick = addItem;
  $("#getCode").onclick = askName;
  $("#nameOk").onclick = nameDone;
  $("#nameBack").onclick = () => $("#nameDlg").close();
  $("#orderName").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); nameDone(); } });
  $("#copyCode").onclick = () => copy($("#codeText").textContent, "Code copied");
  // "Order on eBay" (link set in the site's ebay.js; hidden while there isn't one): copies the code and opens the listing
  const ebay = window.RT3D_EBAY && window.RT3D_EBAY.initials;
  if (ebay) { const buy = $("#buyEbay"); buy.href = ebay; buy.hidden = false; $("#copyCode").classList.remove("primary"); buy.onclick = ebayCopy; }
  $("#copyLink").onclick = () => copy(location.href.split("#")[0] + "#" + $("#codeText").textContent, "Link copied");
  $("#closeCode").onclick = () => $("#codeDlg").close();
  $("#openCode").onclick = () => { $("#loadText").value = ""; $("#loadErr").textContent = ""; $("#loadDlg").showModal(); $("#loadText").focus(); };
  $("#loadCancel").onclick = () => $("#loadDlg").close();
  $("#loadOk").onclick = async () => { try { await openCode($("#loadText").value); $("#loadDlg").close(); toast("Design opened"); } catch (e) { $("#loadErr").textContent = "Can't open that: " + e.message; } };
  changed();
}
init();
