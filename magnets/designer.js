// RT3D magnet customer designer (2026-11-21). Buyers pick a shape (just the name, a locker tag, a circle, heart, star or
// cloud), type a name (and a second line if they like), each with its own font, pick a size, a border and two colours, see
// it in 3D, and get a design code (RTM1-, magnets.js). Made from the ornament designer: the same steps, dropdowns, 3D view
// and fonts (code.js). Usually bought as a set, one for everyone in the family.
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
const F = DesignCode.FONTS, O = Magnets;
const MAX_ITEMS = 20;
const SIZE_NAMES = { S: "Small", M: "Medium", L: "Large" };
// what a size means: a name-only magnet by how tall its letters are, the others by how tall the magnet is
const sizeText = (s, z) => s === "name" ? `letters ${(O.SIZES[z] * 0.34 / 10).toFixed(1)} cm` : `${O.SIZES[z] / 10} cm tall`;

let data = null, view = null, steps = null, colourFor = "c";
const state = { items: [], cur: 0 };
const cur = () => state.items[state.cur];
const colourOf = name => data.colours.find(c => c[0] === name) || data.colours[0];
const pick = (...names) => names.find(n => data.colours.some(c => c[0] === n)) || data.colours[0][0];

function newItem(from) {
  if (from) return JSON.parse(JSON.stringify(from));
  return { s: "name", z: "M", c: pick("White", "Soft White"), k: pick("Blue", "Navy"), r: 1, l: [{ x: "", f: F.lilita ? "lilita" : "poppins" }, { x: "", f: "poppins" }] };
}
const lineCount = t => t.s === "name" ? 1 : 2;
const fontOf = key => `${F[key].weight}|${F[key].web}`;
// the shape maker's design (web fonts stand in for the real ones here)
const engineItem = t => ({ ...t, l: t.l.slice(0, lineCount(t)).map(l => ({ x: l.x, font: fontOf(l.f) })) });
const words = t => t.l.slice(0, lineCount(t)).map(l => l.x.trim()).filter(Boolean);
const label = (t, i) => words(t).join(" · ") || `Magnet ${i + 1}`;
const describe = t => `${O.SHAPES[t.s]} · ${words(t).length ? t.l.slice(0, lineCount(t)).filter(l => l.x.trim()).map(l => F[l.f].label).filter((v, i, a) => a.indexOf(v) === i).join(" and ") : "no words"} · ${t.c} with ${t.k} ${t.s !== "name" && t.r ? "words and border" : "words"} · ${SIZE_NAMES[t.z]}, ${sizeText(t.s, t.z)}`;

// ---- drawing the controls ----
function render() {
  const t = cur();
  const remove = i => { state.items.splice(i, 1); state.cur = Math.min(state.cur, state.items.length - 1); changed(); };
  $("#tabs").replaceChildren(...[...state.items.map((x, i) => el("button", { type: "button", class: "tab" + (i === state.cur ? " on" : ""), onclick: () => { state.cur = i; changed(); } },
    el("i", { style: `background:${colourOf(x.c)[1]}` }), label(x, i),
    state.items.length > 1 ? el("span", { class: "x", role: "button", tabindex: "0", "aria-label": "Remove this magnet", onclick: e => { e.stopPropagation(); remove(i); } }, "×") : null)),
    state.items.length < MAX_ITEMS ? el("button", { type: "button", class: "tab add", onclick: addItem }, "+ Add magnet") : null].filter(Boolean));
  $("#orderCount").textContent = `${state.items.length} magnet${state.items.length > 1 ? "s" : ""}`;
  $("#orderList").replaceChildren(...state.items.map((x, i) => el("button", { type: "button", class: "order-row" + (i === state.cur ? " on" : ""), onclick: () => { state.cur = i; changed(); steps.open("stepWords"); } },
    el("i", { style: `background:${colourOf(x.c)[1]}` }),
    el("span", {}, el("b", {}, `${i + 1}. ${label(x, i)}`), el("small", {}, describe(x))),
    el("span", { class: "edit" }, i === state.cur ? "Editing" : "Edit"))));
  $("#addItem2").hidden = state.items.length >= MAX_ITEMS;
  $("#shapes").replaceChildren(...Object.entries(O.SHAPES).map(([k, v]) => el("button", { type: "button", class: t.s === k ? "on" : "", "aria-pressed": t.s === k ? "true" : "false", onclick: () => { t.s = k; changed(); } }, tile(k), v)));
  $("#shapeHint").textContent = O.SHAPE_HINTS[t.s];
  $("#lines").replaceChildren(...t.l.slice(0, lineCount(t)).map((l, i) => lineCard(l, i)));
  $("#wordsHint").textContent = t.s === "name" ? "A name-only magnet is just the name, so it has one line. Chunky fonts like Friendly or Bubbly look best."
    : "The words grow as big as the shape allows. A second line is optional: a class, a locker number, a pet's name…";
  $("#borderBox").hidden = t.s === "name";
  document.querySelectorAll("#size button").forEach(x => { x.classList.toggle("on", x.dataset.v === t.z); x.querySelector("small").textContent = sizeText(t.s, x.dataset.v); });
  document.querySelectorAll("#border button").forEach(x => x.classList.toggle("on", +x.dataset.v === (t.r ? 1 : 0)));
  $("#c2Label").textContent = t.s !== "name" && t.r ? "Words and border" : "Words";
  $("#c1Name").textContent = t.c; $("#c2Name").textContent = t.k;
  $("#c1Dot").style.background = colourOf(t.c)[1]; $("#c2Dot").style.background = colourOf(t.k)[1];
  document.querySelectorAll("#colourFor button").forEach(x => x.classList.toggle("on", x.dataset.v === colourFor));
  $("#colours").replaceChildren(...data.colours.map(([n, hex, tr]) => el("button", { type: "button", class: (tr ? "trans " : "") + (n === t[colourFor] ? "on" : ""), title: n, "aria-label": n, style: `background-color:${hex}`, onclick: () => { t[colourFor] = n; changed(); } })));
  refreshLabels();
}
// a small picture of each shape, drawn by the shape maker itself (made once), with the border and a word shown faintly
const tiles = new Map();
function tile(s) {
  if (!tiles.has(s)) {
    const L = O.layout({ s, z: "M", r: 1, l: [{ x: s === "name" ? "Mia" : "Hi", font: fontOf("poppins") }] }, 0.25), src = L.back;
    const c = document.createElement("canvas"); c.width = c.height = 88;
    const g = c.getContext("2d"), k = Math.min(80 / src.width, 80 / src.height), w = src.width * k, h = src.height * k;
    const tmp = document.createElement("canvas"); tmp.width = src.width; tmp.height = src.height;
    const tg = tmp.getContext("2d"), d = src.getContext("2d").getImageData(0, 0, src.width, src.height);
    const f = L.front.getContext("2d").getImageData(0, 0, src.width, src.height).data;
    for (let i = 0; i < d.data.length; i += 4) { d.data[i + 3] = d.data[i] > 127 ? (f[i] > 127 ? 95 : 255) : 0; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; }
    tg.putImageData(d, 0, 0);
    g.imageSmoothingEnabled = true; g.drawImage(tmp, (88 - w) / 2, (88 - h) / 2, w, h);
    tiles.set(s, c.toDataURL());
  }
  return el("span", { class: "orn-icon", style: `-webkit-mask-image:url(${tiles.get(s)});mask-image:url(${tiles.get(s)})`, "aria-hidden": "true" });
}
const onPhone = () => matchMedia("(pointer: coarse)").matches;

function lineCard(l, i) {
  const max = O.MAX_CHARS[i];
  const input = el("input", { type: "text", value: l.x, maxlength: max, placeholder: i ? "Second line (optional), e.g. Locker 12" : "Type a name", autocomplete: "off", autocapitalize: "words", "aria-label": i ? "Second line" : "The name",
    oninput: e => { l.x = e.target.value; changed(true); fonts.refresh(); } });
  let caret = null;
  for (const ev of ["keyup", "click", "input"]) input.addEventListener(ev, () => { caret = input.selectionStart; });
  const insert = ch => {
    const p = caret ?? input.value.length;
    if ((input.value + ch).length > max + 4) return;
    l.x = input.value.slice(0, p) + ch + input.value.slice(p); input.value = l.x; caret = p + ch.length;
    changed(true); fonts.refresh();
    if (!onPhone()) { input.focus(); input.setSelectionRange(p + ch.length, p + ch.length); }
    toast("Icon added");
  };
  const fonts = Picker.fonts({ groups: Picker.groupsOf(F), value: l.f, sample: () => (l.x.trim() || (i ? "Locker 12" : "Name")).slice(0, 14), onPick: k => { l.f = k; changed(); }, label: i ? "Second line font" : "Name font" });
  const icons = Picker.icons({ onPick: e => insert(e.ch) });
  return el("div", { class: "line" }, i ? el("div", { class: "line-head" }, "Second line") : null, input, el("div", { class: "pick-pair" }, fonts.root, icons.root));
}

// ---- preview ----
let timer = 0;
function changed(quiet) {
  save();
  if (!quiet) render(); else refreshLabels();
  clearTimeout(timer); timer = setTimeout(draw, quiet ? 110 : 0);
}
// typing only updates the names and summaries, so the box in use keeps the keyboard
function refreshLabels() {
  const i = state.cur, t = cur(), name = label(t, i), tab = $("#tabs").children[i], row = $("#orderList").children[i];
  if (tab) { const n = [...tab.childNodes].find(c => c.nodeType === 3); if (n) n.textContent = name; }
  if (row) { row.querySelector("b").textContent = `${i + 1}. ${name}`; row.querySelector("small").textContent = describe(t); }
  $("#nowShape").textContent = O.SHAPES[t.s];
  $("#nowWords").textContent = words(t).join(" · ");
  $("#nowSize").textContent = `${SIZE_NAMES[t.z]}${t.s !== "name" ? (t.r ? ", border" : ", no border") : ""}`;
  $("#nowColour").textContent = `${t.c}, ${t.k}`;
  $("#barSum").replaceChildren(el("b", {}, name), `${state.items.length} magnet${state.items.length > 1 ? "s" : ""} in this order`);
}
// The parts are made lying flat (as they print); the view stands the magnet up facing the camera at its true size against
// a camera that never moves, so a Large one looks bigger than a Small one.
const VIEW_S = 100 / 150;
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
    await Promise.all(t.l.slice(0, lineCount(t)).map(l => document.fonts.load(`${F[l.f].weight} 40px "${F[l.f].web}"`, l.x || "A").catch(() => {})));
    const p = O.parts(engineItem(t), 0.12);
    $("#meta").textContent = `About ${Math.round(p.w - 3)} × ${Math.round(p.h - 3)} mm and ${p.depth.toFixed(1)} mm thick, with ${p.magnets} magnet${p.magnets > 1 ? "s" : ""} in the back`;
    $("#warn").hidden = !p.warn.length; $("#warn").textContent = p.warn[0] || "";
    if (view && p.back) {
      const c = hexRgb(colourOf(t.c)[1]);
      view.setBase(Tags.soup(stand(p.back, p.h)), { H: p.h * VIEW_S, R: 52, outerAt: () => 1e9, bandLo: 0, bandHi: 0 });
      view.setScene({ color: c, color2: c, mode: 0, wall: null, floor: null, part: stand(p.front, p.h), partKind: 2, partColor: hexRgb(colourOf(t.k)[1]), more: [{ mesh: stand(p.low, p.h), color: c }], sink: 0 });
    }
  } catch (e) { console.error(e); }
  finally { drawing = false; if (drawAgain) { drawAgain = false; draw(); } }
}

// another magnet for the same order: same shape, fonts and colours as the one on screen, with the words left to type
function addItem() {
  if (state.items.length >= MAX_ITEMS) return;
  const t = newItem(cur()); t.l.forEach(l => { l.x = ""; });
  state.items.push(t); state.cur = state.items.length - 1; changed();
  steps.open("stepWords");
  toast(`Magnet ${state.items.length} added: type its name`);
  setTimeout(() => { const inp = document.querySelector(".line input"); if (inp && !onPhone()) inp.focus({ preventScroll: true }); }, 350);
}

// ---- codes ----
const designNow = () => ({ n: state.orderName || "", o: state.items });
const summary = () => state.items.map((t, i) => `${state.items.length > 1 ? i + 1 + ". " : ""}${words(t).length ? `"${words(t).join(" / ")}" ` : ""}${describe(t)}`).join(" | ");
function askName() {
  const empty = state.items.findIndex(t => !words(t).length);
  if (empty >= 0) { state.cur = empty; changed(); steps.open("stepWords"); toast(`Magnet ${empty + 1} needs a name`); return; }
  $("#orderName").value = state.orderName || ""; $("#nameErr").textContent = "";
  $("#nameSummary").textContent = `Your order: ${state.items.length} magnet${state.items.length > 1 ? "s" : ""}. ${summary()}`;
  $("#nameDlg").showModal(); $("#orderName").focus();
}
function nameDone() {
  const v = $("#orderName").value.trim();
  if (!v) { $("#nameErr").textContent = "Please add your name or eBay username."; $("#orderName").focus(); return; }
  state.orderName = v; save(); $("#nameDlg").close(); showCode();
}
async function showCode() {
  $("#ebayNote").hidden = true;
  const code = await O.encode(designNow(), F);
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
const tidy = t => { const o = O.clean(t, F); if (!known(o.c)) o.c = pick("White", "Soft White"); if (!known(o.k)) o.k = pick("Blue", "Navy"); return o; };
async function openCode(text) {
  const d = await O.decode(text, F);
  state.items = d.o.slice(0, MAX_ITEMS).map(tidy);
  state.cur = 0;
  if (d.n) state.orderName = d.n;
  changed();
}

let toastTimer = 0;
function toast(t) { const x = $("#toast"); x.textContent = t; x.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => x.hidden = true, 2600); }
function save() { try { localStorage.setItem("rt3d-magnet-designer", JSON.stringify(state)); } catch { } }

async function init() {
  data = await (await fetch("data.json", { cache: "no-cache" })).json();
  await Picker.loadFonts(Object.values(F));
  steps = Picker.steps();
  document.querySelectorAll("#colourFor button").forEach(x => x.onclick = () => { colourFor = x.dataset.v; render(); });
  view = View3D.create($("#view"), { yaw: 0.32, pitch: 0.14 });
  if (!view) { $("#warn").hidden = false; $("#warn").textContent = "Your browser can't show 3D, but you can still make your code."; }
  // a code in the link (#RTM1-…) wins; otherwise carry on from last time
  let loaded = false;
  if (location.hash.includes("RTM")) { try { await openCode(decodeURIComponent(location.hash)); loaded = true; } catch { } }
  if (!loaded) {
    try { const s = JSON.parse(localStorage.getItem("rt3d-magnet-designer") || "null"); if (s && Array.isArray(s.items)) { state.items = s.items.slice(0, MAX_ITEMS).map(tidy); state.cur = s.cur | 0; state.orderName = s.orderName; } } catch { }
    if (!state.items.length) { const t = newItem(); t.l[0].x = "Mia"; state.items = [t]; }
    state.cur = Math.min(Math.max(state.cur, 0), state.items.length - 1);
  }
  document.querySelectorAll("#size button").forEach(x => x.onclick = () => { cur().z = x.dataset.v; changed(); });
  document.querySelectorAll("#border button").forEach(x => x.onclick = () => { cur().r = +x.dataset.v; changed(); });
  $("#addItem2").onclick = addItem;
  $("#getCode").onclick = askName;
  $("#nameOk").onclick = nameDone;
  $("#nameBack").onclick = () => $("#nameDlg").close();
  $("#orderName").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); nameDone(); } });
  $("#copyCode").onclick = () => copy($("#codeText").textContent, "Code copied");
  const ebay = window.RT3D_EBAY && window.RT3D_EBAY.magnets;
  if (ebay) { const buy = $("#buyEbay"); buy.href = ebay; buy.hidden = false; $("#copyCode").classList.remove("primary"); buy.onclick = ebayCopy; }
  $("#copyLink").onclick = () => copy(location.href.split("#")[0] + "#" + $("#codeText").textContent, "Link copied");
  $("#closeCode").onclick = () => $("#codeDlg").close();
  $("#openCode").onclick = () => { $("#loadText").value = ""; $("#loadErr").textContent = ""; $("#loadDlg").showModal(); $("#loadText").focus(); };
  $("#loadCancel").onclick = () => $("#loadDlg").close();
  $("#loadOk").onclick = async () => { try { await openCode($("#loadText").value); $("#loadDlg").close(); toast("Design opened"); } catch (e) { $("#loadErr").textContent = "Can't open that: " + e.message; } };
  changed();
}
init();
