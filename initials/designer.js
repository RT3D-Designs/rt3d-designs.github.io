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
const MAKE_NAMES = { w: "A wall letter", s: "A letter on a table stand", f: "A letter that stands on its own", c: "A cake topper" };
const SIZE_NAMES = { S: "Small", M: "Medium", L: "Large" };
const SLIDERS = ["ns", "px", "py", "a"];

let data = null, view = null, steps = null, colourFor = "lc";
// the big letter's fonts: everything but the scripts and handwriting
const LETTER_F = Object.fromEntries(Object.entries(F).filter(([, f]) => Initials.letterFont(f)));   // colourFor: which part the colours apply to, lc the letter or k the name
const state = { items: [], cur: 0, kind: "", kinds: {} };
const cur = () => state.items[state.cur];
const colourOf = name => data.colours.find(c => c[0] === name) || data.colours[0];
const pick = (...names) => names.find(n => data.colours.some(c => c[0] === n)) || data.colours[0][0];

function newItem(from) {
  if (from) return JSON.parse(JSON.stringify(from));
  return { L: "A", lf: "alfa", lc: pick("Baby Blue", "Blue"), x: "", f: "pacifico", k: pick("White", "Lumi White"), bc: pick("Navy", "Charcoal", "Black"), z: "M", m: "w", hang: false, t: "",
    x2: "", f2: Initials.LINE2_FONT, ch: [], ...Initials.DEFAULTS };
}
// a new charm (2026-12-04): a heart, placed clear of the ones already there
const CHARM_SPOTS = [{ x: 30, y: 32 }, { x: -30, y: 32 }, { x: 32, y: -28 }];
const newCharm = t => ({ e: "heart", k: pick("Pink", "Hot Pink", "Red"), b: pick("White", "Lumi White"), ...Initials.CHARM_DEFAULTS, ...CHARM_SPOTS[t.ch.length % CHARM_SPOTS.length] });
const fontOf = key => `${F[key].weight}|${F[key].web}`;
// the shape maker's design (web fonts stand in for the real ones here)
const engineItem = t => ({ ...t, lfont: fontOf(t.lf), font: fontOf(t.f), font2: fontOf(t.f2 in F ? t.f2 : Initials.LINE2_FONT), plate: Initials.backing(t) });
const label = t => t.x.trim() ? `${t.L} · ${t.x.trim()}` : `Letter ${t.L}`;
const emoteName = ch => Initials.charmName(ch).toLowerCase();
const charmWords = t => t.ch.length ? ` · ${t.ch.map(c => `${emoteName(c.e)} charm${Initials.charmText(c.e, c.t) ? ` "${Initials.charmText(c.e, c.t)}"` : ""} (${c.k}${c.b !== c.k ? ` on ${c.b}` : ""})`).join(", ")}` : "";
const MOUNT_WORDS = { s: " · on a table stand", f: " · stands on its own (flat bottom)", c: " · cake topper with spikes" };
const describe = t => `${t.L} in ${F[t.lf].label}${Initials.textureOf(t) ? ", knit" : ""}, ${t.lc} · ${t.x.trim() ? `name in ${F[t.f].label}, ${t.k}${Initials.line2(t) ? `, second line "${Initials.line2(t)}" in ${F[t.f2].label}` : ""}${Initials.backing(t) ? `, on a ${t.bc} backing` : ""}` : "no name"}${charmWords(t)} · ${SIZE_NAMES[t.z]} ${Initials.SIZES[t.z] / 10} cm${MOUNT_WORDS[t.m] || (t.hang ? " · keyhole slots" : "")}`;
// the colour being picked: the letter's, the name's, the backing's, or a charm's ("ch0k" charm 1's icon, "ch0b" its edge)
const colourGet = (t, key) => { const m = key.match(/^ch(\d)([kb])$/); return m ? (t.ch[+m[1]] || {})[m[2]] : t[key]; };
const colourSet = (t, key, v) => { const m = key.match(/^ch(\d)([kb])$/); if (m) { if (t.ch[+m[1]]) t.ch[+m[1]][m[2]] = v; } else t[key] = v; };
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
  $("#charmList").replaceChildren(...t.ch.map((c, i) => charmCard(t, c, i)));
  $("#addCharm").hidden = t.ch.length >= Initials.MAX_CHARMS;
  $("#addBirth").hidden = t.ch.length > Initials.MAX_CHARMS - BIRTH_SET.length || t.ch.some(c => BIRTH_SET.includes(c.e));
  const backed = Initials.backing(t);
  $("#c3Btn").hidden = !backed; if (!backed && colourFor === "bc") colourFor = "lc";
  if (/^ch/.test(colourFor)) colourFor = "lc";   // charm colours are picked in the charm's own card now
  $("#c3Name").textContent = t.bc; $("#c3Dot").style.background = colourOf(t.bc)[1];
  for (const k of SLIDERS) { $("#" + k).value = t[k]; $("#" + k + "Out").textContent = sliderWords[k](t[k]); }
  document.querySelectorAll("#size button").forEach(x => { x.classList.toggle("on", x.dataset.v === t.z); x.querySelector("small").textContent = `${Initials.SIZES[x.dataset.v] / 10} cm tall`; });
  document.querySelectorAll("#hang button").forEach(x => x.classList.toggle("on", (x.dataset.v === "1") === !!t.hang));
  // what you're making (2026-12-05): picked on the first screen, shown at the top of the steps
  const mk = Initials.mountOf(t);
  $("#makingName").textContent = MAKE_NAMES[mk];
  $("#makingPic").innerHTML = (document.querySelector(`#makeGrid button[data-v="${mk}"] svg`) || {}).outerHTML || "";
  document.querySelectorAll("#makeGrid button").forEach(x => x.classList.toggle("on", x.dataset.v === mk));
  // finish (2026-11-24): smooth or knit; knit isn't offered on cake toppers
  const fin = $("#finishBox");
  if (fin) { fin.hidden = Initials.mountOf(t) === "c"; document.querySelectorAll("#finish button").forEach(x => x.classList.toggle("on", x.dataset.v === Initials.textureOf(t))); }
  $("#hangBox").hidden = Initials.mountOf(t) !== "w";
  $("#mountHint").textContent = { w: "Keyhole slots for screws, or a flat back for Command strips (pick in Size).",
    s: "Comes with a base it stands in. Even round shapes like 0, 3 and 8 stand up.",
    f: "Thicker, with a flat bottom. Letters with a narrow point (like Y in some fonts) suit the table stand better: you'll see a note if yours does.",
    c: "Spikes underneath push into the cake. Small or Medium suits most cakes." }[mk];
  $("#c1Name").textContent = t.lc; $("#c2Name").textContent = t.k;
  $("#c1Dot").style.background = colourOf(t.lc)[1]; $("#c2Dot").style.background = colourOf(t.k)[1];
  document.querySelectorAll("#colourFor button").forEach(x => x.classList.toggle("on", x.dataset.v === colourFor));
  $("#colours").replaceChildren(...data.colours.map(([n, hex, tr]) => el("button", { type: "button", class: (tr ? "trans " : "") + (n === colourGet(t, colourFor) ? "on" : ""), title: n, "aria-label": n, style: `background-color:${hex}`, onclick: () => { colourSet(t, colourFor, n); changed(); } })));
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
  // the second line (2026-12-04): smaller, under the name, in a font of its own
  const fonts2 = Picker.fonts({ groups: Picker.groupsOf(F), value: t.f2 in F ? t.f2 : Initials.LINE2_FONT, sample: () => (t.x2.trim() || "est. 2026").slice(0, 14), onPick: k => { t.f2 = k; changed(); }, label: "Second line font" });
  const input2 = el("input", { type: "text", value: t.x2 || "", maxlength: MAX_CHARS, placeholder: "Optional: a date, a surname, est. 2026", autocomplete: "off", "aria-label": "Second line",
    oninput: e => { const had = !!t.x2.trim(); t.x2 = e.target.value; changed(!!t.x2.trim() === had); fonts2.refresh(); } });
  const size2 = el("input", { type: "range", id: "n2", step: "1", min: Initials.LIMITS.n2[0], max: Initials.LIMITS.n2[1], value: t.n2, "aria-label": "Second line size",
    oninput: e => { t.n2 = +e.target.value; $("#n2Out").textContent = `${e.target.value}% of the name`; changed(true); } });
  const second = el("div", { class: "line2" }, el("div", { class: "label" }, "Second line"), input2, el("div", { class: "pick-pair" }, fonts2.root),
    el("div", { class: "range", style: "margin-top:8px" }, size2, el("output", { id: "n2Out" }, `${t.n2}% of the name`)),
    el("p", { class: "hint", style: "margin:8px 0 0" }, "A smaller line under the name. With a second line the name always comes on a backing that holds both lines together."));
  return el("div", { class: "line" }, input, el("div", { class: "pick-pair" }, fonts.root, icons.root),
    el("p", { class: "hint", id: "nameHint", style: "margin:8px 0 0" }, nameHint(t)), second);
}

// step 4 (2026-12-04): a charm's card: its icon (tap to change it), and where it sits
const CHARM_SLIDERS = [["s", "Size", v => `${Math.round(Initials.SIZES[cur().z] * v / 100)} mm`], ["x", "Left and right", v => Math.abs(v) < 1 ? "Centred" : `${Math.abs(v)}% ${v > 0 ? "right" : "left"}`],
  ["y", "Up and down", v => Math.abs(v) < 1 ? "Centred" : `${Math.abs(v)}% ${v > 0 ? "up" : "down"}`], ["a", "Tilt", v => v ? `${Math.abs(v)}° ${v > 0 ? "up" : "down"}` : "Level"]];
function charmCard(t, c, i) {
  // the charm set (2026-12-05): RT3D's own playful charms, each shown as the little printed piece in this charm's colours
  const k = colourOf(c.k)[1], b = colourOf(c.b)[1];
  const head = el("div", { class: "charm-head" },
    el("img", { src: Initials.charmIcon(c.e, 64, k, b, c.t), alt: "", width: 40, height: 40 }),
    el("b", {}, `Charm ${i + 1}: ${emoteName(c.e)}`),
    el("button", { type: "button", class: "text-more", onclick: () => { t.ch.splice(i, 1); charmPart.splice(i, 1); changed(); } }, "Remove"));
  const grid = el("div", { class: "charm-pick", role: "group", "aria-label": `Charm ${i + 1} shape` },
    ...Object.entries(Initials.CHARMS).map(([key, ch]) => el("button", { type: "button", class: key === c.e ? "on" : "", title: ch.name, "aria-label": ch.name, "aria-pressed": key === c.e ? "true" : "false",
      onclick: () => { if (c.e !== key) { c.e = key; delete c.t; if (Initials.CHARMS[key].text && c.s < 24) c.s = 24; } changed(); } }, el("img", { src: Initials.charmIcon(key, 56, k, b), alt: "", width: 34, height: 34 }))));
  // colours (2026-12-05): picked here in the charm's own card, the charm then its edge
  const part = charmPart[i] || "k";
  const parts = el("div", { class: "seg charm-parts" }, ...[["k", "Charm"], ["b", "Edge"]].map(([p, name]) => el("button", { type: "button", class: p === part ? "on" : "",
    onclick: () => { charmPart[i] = p; render(); } }, el("i", { class: "dot", style: `background:${colourOf(c[p])[1]}` }), name, el("small", {}, c[p]))));
  const sw = el("div", { class: "swatches charm-swatches", role: "group", "aria-label": `Charm ${i + 1}${part === "b" ? " edge" : ""} colour` },
    ...data.colours.map(([n, hex, tr]) => el("button", { type: "button", class: (tr ? "trans " : "") + (n === c[part] ? "on" : ""), title: n, "aria-label": n, style: `background-color:${hex}`,
      onclick: () => { c[part] = n; changed(); } })));
  const sliders = CHARM_SLIDERS.map(([key, name, words]) => {
    const out = el("output", {}, words(c[key]));
    const s = el("input", { type: "range", step: "1", min: Initials.CHARM_LIMITS[key][0], max: Initials.CHARM_LIMITS[key][1], value: c[key], "aria-label": `Charm ${i + 1} ${name.toLowerCase()}`,
      oninput: ev => { c[key] = +ev.target.value; out.textContent = words(c[key]); changed(true); } });
    return [el("div", { class: "label" }, name), el("div", { class: "range" }, s, out)];
  }).flat();
  // the birth set's words (2026-12-06): the date, time, weight or length, typed here
  const tx = Initials.CHARMS[c.e] && Initials.CHARMS[c.e].text;
  const words = tx ? [el("div", { class: "label" }, tx.label), el("input", { type: "text", class: "charm-words", maxlength: String(tx.max), value: Initials.charmText(c.e, c.t), placeholder: tx.def,
    "aria-label": `Charm ${i + 1} ${tx.label.toLowerCase()}`, oninput: ev => { c.t = ev.target.value; changed(true); }, onchange: () => changed() })] : [];
  return el("div", { class: "charm-card" }, head, grid, ...words, el("div", { class: "label" }, "Colours"), parts, sw, ...sliders);
}
const charmPart = [];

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
  $("#nowCharms").textContent = t.ch.length ? t.ch.map(c => emoteName(c.e)).join(", ") : "None";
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
    await Promise.all([[t.lf, t.L], [t.f, t.x || "A"], [t.f2 in F ? t.f2 : Initials.LINE2_FONT, t.x2 || "A"]].map(([k, text]) => document.fonts.load(`${F[k].weight} 40px "${F[k].web}"`, text).catch(() => {})));
    const p = Initials.parts(engineItem(t));
    $("#meta").textContent = `About ${Math.round(p.h)} mm tall, ${Math.round(p.w)} mm wide and ${Math.round(p.depth)} mm thick`;
    $("#warn").hidden = !p.warn.length; $("#warn").textContent = p.warn[0] || "";
    if (view && p.back) {
      view.setBase(Tags.soup(stand(p.back, p.h)), { H: p.h * VIEW_S, R: 84, outerAt: () => 1e9, bandLo: 0, bandHi: 0 });
      view.setScene({ color: hexRgb(colourOf(t.lc)[1]), color2: hexRgb(colourOf(t.lc)[1]), mode: 0, wall: null, floor: null, part: stand(p.front, p.h), partKind: 2, partColor: hexRgb(colourOf(t.k)[1]), more: [{ mesh: stand(p.plate, p.h), color: hexRgb(colourOf(t.bc)[1]) }, { mesh: stand(p.stand, p.h), color: hexRgb(colourOf(t.lc)[1]) }, { mesh: stand(p.spikes, p.h), color: hexRgb(colourOf(t.lc)[1]) },
        ...p.charms.flatMap(c => [{ mesh: stand(c.edge, p.h), color: hexRgb(colourOf(c.b)[1]) }, { mesh: stand(c.icon, p.h), color: hexRgb(colourOf(c.k)[1]) }])], sink: 0 });
    }
  } catch (e) { console.error(e); }
  finally { drawing = false; if (drawAgain) { drawAgain = false; draw(); } }
}

// the first screen (2026-12-05): what you're making comes first, every time the page opens, so it isn't lost in the
// Size step. Each card says when there's a design of the customer's own waiting in it.
function choosing(on) {
  if (on) { keep(); save(); }
  document.body.classList.toggle("choosing", on);
  $("#makeScreen").hidden = !on;
  document.querySelectorAll("#makeGrid button").forEach(x => {
    const k = state.kinds[x.dataset.v], mine = k && k.items && k.items.length && !isStarter(x.dataset.v, k.items);
    let tag = x.querySelector(".saved");
    if (!mine) { if (tag) tag.remove(); return; }
    if (!tag) { tag = el("span", { class: "saved" }); x.append(tag); }
    tag.textContent = k.items.length > 1 ? `Your ${k.items.length} letters` : `Your design: ${label(k.items[0])}`;
  });
  scrollTo(0, 0);
}
// a starter design for each kind, the same as its card's picture, so there's something lovely on screen straight away
const STARTERS = {
  w: () => ({ L: "A", x: "Mila", lc: pick("Baby Blue", "Sky"), ch: [] }),
  s: () => ({ L: "E", x: "Ruby", lc: pick("Baby Pink", "Pink") }),
  f: () => ({ L: "L", x: "Theo", lc: pick("Sage", "Pistachio") }),
  c: () => ({ L: "M", x: "Ivy", x2: "is one", lc: pick("Butter", "Cream") })
};
const starter = m => { const t = { ...newItem(), k: pick("White", "Soft White"), ...STARTERS[m](), m }; if (m === "w") t.ch = [placeCharm(t, { ...newCharm(t), e: "heart" })]; return t; };
const isStarter = (m, items) => items.length === 1 && JSON.stringify(Initials.clean(items[0], F)) === JSON.stringify(Initials.clean(starter(m), F));
function makeChosen(m) {
  keep();
  state.kind = m;
  const k = state.kinds[m];
  state.items = k && Array.isArray(k.items) && k.items.length ? k.items : [starter(m)];
  state.cur = Math.min(Math.max(k ? k.cur | 0 : 0, 0), state.items.length - 1);
  for (const t of state.items) { t.m = m; if (m === "c" && t.z === "L") t.z = "M"; }   // large is too big for most cakes
  choosing(false); changed();
  steps.open("stepLetter");
}

// the birth set (2026-12-06): date, time, weight and length in one go, pink on white, or white on pink for a pink letter
const BIRTH_SET = ["calendar", "clock", "feet", "ruler"];
function addBirthSet() {
  const t = cur(), room = Initials.MAX_CHARMS - t.ch.length; if (room < BIRTH_SET.length) return;
  const pinkish = /pink|rose|blush|coral|red/i.test(t.lc);   // pink charms on white edges, as in the reel, unless the letter is pink already
  for (const e of BIRTH_SET) t.ch.push(placeCharm(t, { ...newCharm(t), e, ...(pinkish ? { k: pick("White"), b: pick("Pastel Rose", "Pink") } : { k: pick("Baby Pink", "Pink"), b: pick("White") }), s: 24 }));
  changed(); toast("Birth set added: type the date, time, weight and length on each charm");
}
// a new charm goes where it fits (2026-12-05): the first spot, out from the corners towards the middle, where it sits on
// the letter and touches nothing (a fixed corner was off the letter on an A); if there's nowhere, the usual spot
const SPOTS = [[30, 32], [-30, 32], [32, -28], [-32, -28], [0, 40], [0, -36], [36, 0], [-36, 0], [20, 20], [-20, 20], [20, -20], [-20, -20], [0, 22], [0, -22]];
function placeCharm(t, c) {
  for (const s of [c.s, 15, 10]) for (const [x, y] of SPOTS) {
    const trial = { ...c, x, y, s }, i = t.ch.length;
    try {
      const warn = Initials.layout(engineItem({ ...t, ch: [...t.ch, trial] }), 1).warn;
      if (!warn.some(w => w.includes(`Charm ${i + 1} `) || w.includes(`and ${i + 1} `))) return trial;
    } catch { return c; }
  }
  return c;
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
const tidy = t => { const o = Initials.clean(t, F); if (!known(o.lc)) o.lc = pick("Baby Blue", "Blue"); if (!known(o.k)) o.k = pick("White", "Lumi White"); if (!known(o.bc)) o.bc = pick("Navy", "Charcoal", "Black");
  for (const c of o.ch) { if (!known(c.k)) c.k = pick("Pink", "Hot Pink", "Red"); if (!known(c.b)) c.b = pick("White", "Lumi White"); }
  return o; };
async function openCode(text) {
  const d = await Initials.decode(text, F);
  state.items = d.i.slice(0, MAX_ITEMS).map(tidy);
  state.cur = 0;
  if (state.kind !== undefined && state.items.length) { state.kind = Initials.mountOf(state.items[0]); for (const t of state.items) t.m = state.kind; if (!document.body.classList.contains("choosing")) {} else choosing(false); }
  if (d.n) state.orderName = d.n;
  changed();
}

let toastTimer = 0;
function toast(t) { const x = $("#toast"); x.textContent = t; x.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => x.hidden = true, 2600); }
// saved in this browser (2026-12-05): one design per kind (wall letter, table stand, stands on its own, cake topper), so
// each card on the first screen opens the customer's own design for it, or its starter the first time
function keep() { if (state.kind) state.kinds[state.kind] = { items: state.items, cur: state.cur }; }
function save() { keep(); try { localStorage.setItem("rt3d-initial-designer", JSON.stringify({ v: 2, kind: state.kind, kinds: state.kinds, orderName: state.orderName })); } catch { } }

async function init() {
  data = await (await fetch("data.json", { cache: "no-cache" })).json();
  await Picker.loadFonts(Object.values(F));
  steps = Picker.steps();
  document.querySelectorAll("#colourFor button").forEach(x => x.onclick = () => { colourFor = x.dataset.v; render(); });
  view = View3D.create($("#view"), { yaw: 0.32, pitch: 0.14 });
  if (!view) { $("#warn").hidden = false; $("#warn").textContent = "Your browser can't show 3D, but you can still make your code."; }
  // a code in the link (#RTI1-…) wins; otherwise carry on from last time
  try {
    const s = JSON.parse(localStorage.getItem("rt3d-initial-designer") || "null");
    const fix = k => k && Array.isArray(k.items) && k.items.length ? { items: k.items.slice(0, MAX_ITEMS).map(tidy), cur: k.cur | 0 } : null;
    if (s && s.kinds) for (const [m, k] of Object.entries(s.kinds)) { if (STARTERS[m] && fix(k)) state.kinds[m] = fix(k); }
    else if (s && Array.isArray(s.items) && s.items.length) state.kinds[Initials.mountOf(s.items[0])] = fix(s);   // saved before 2026-12-05
    if (s) state.orderName = s.orderName;
  } catch { }
  // a code in the link (#RTI1-…) opens straight into its design; otherwise the first screen
  let loaded = false;
  if (location.hash.includes("RTI")) { try { await openCode(decodeURIComponent(location.hash)); loaded = true; } catch { } }
  if (loaded) { state.kind = Initials.mountOf(state.items[0]); for (const t of state.items) t.m = state.kind; }
  else { state.kind = ""; state.items = [starter("w")]; state.cur = 0; }
  document.querySelectorAll("#size button").forEach(x => x.onclick = () => { cur().z = x.dataset.v; changed(); });
  document.querySelectorAll("#hang button").forEach(x => x.onclick = () => { cur().hang = x.dataset.v === "1"; changed(); });
  document.querySelectorAll("#makeGrid button").forEach(x => x.onclick = () => makeChosen(x.dataset.v));
  $("#changeMake").onclick = () => choosing(true);
  document.querySelectorAll("#finish button").forEach(x => x.onclick = () => { cur().t = x.dataset.v; changed(); });
  for (const k of SLIDERS) {
    const s = $("#" + k); [s.min, s.max] = Initials.LIMITS[k];
    s.oninput = () => { cur()[k] = +s.value; changed(true); };
  }
  $("#recentre").onclick = () => { Object.assign(cur(), { px: 0, py: 0, a: 0 }); changed(); };
  $("#addItem2").onclick = addItem;
  $("#addBirth").onclick = addBirthSet;
  $("#addCharm").onclick = () => { const t = cur(); if (t.ch.length >= Initials.MAX_CHARMS) return; t.ch.push(placeCharm(t, newCharm(t))); charmPart[t.ch.length - 1] = "k"; changed(); toast(`Charm ${t.ch.length} added: pick a shape and colours`); };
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
  if (loaded) changed(); else { render(); choosing(true); }
}
init();
