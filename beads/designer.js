// RT3D name bead garland designer (2026-12-01). Buyers pick a theme (everyday, baby, birthday, Christmas and the seasons),
// type the words, then change anything: the letter beads' font, size, shape and colours, the spacer beads between the
// letters, at the ends and for spaces, the rope and its ends. The 3D view shows the garland hanging, threads each new
// letter on as it's typed, and replays the whole thing with "Thread it". Any single bead can be changed by tapping it.
// Codes start RTB1- (beads.js). The same steps, dialogs and styles as the other RT3D designers.
"use strict";

const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v; else if (k === "style") e.style.cssText = v; else if (k === "html") e.innerHTML = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) e.append(c.nodeType ? c : String(c));
  return e;
};
const B = Beads, ALL_FONTS = DesignCode.FONTS;
const F = Object.fromEntries(B.FONT_KEYS.filter(k => ALL_FONTS[k]).map(k => [k, ALL_FONTS[k]]));
const MAX_ITEMS = 10;
const money = v => "$" + v.toFixed(2);
// the store's coming-soon sampler (shopify-themegen-beads.mjs) sets RT3D_SAMPLER: no prices until it goes on sale
const SAMPLER = !!window.RT3D_SAMPLER;
const hex = B.colourHex;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

let view = null, steps = null, fontPick = null;
const state = { items: [], cur: 0, orderName: "", sel: -1, slot: null, colourAt: 0 };
const cur = () => state.items[state.cur];

// ---------------- bead pictures (2D, for tiles, slots and the bead strip) ----------------
const pathOf = (pts, k, cx, cy) => "M" + pts.map(([x, y]) => `${(cx + x * k).toFixed(1)} ${(cy - y * k).toFixed(1)}`).join("L") + "Z";
const shadeHex = (h, f) => { const n = parseInt(h.slice(1), 16); return "#" + [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v * f).toString(16).padStart(2, "0")).join(""); };
const shade = shadeHex;
// one bead as SVG markup, `px` tall for a full-size bead (small ones come out smaller)
function beadSvg(b, it, px = 34) {
  const small = b.small ? 0.7 : 1, line = `stroke="${shade(hex(b.c), 0.72)}" stroke-width="1.2"`;
  if (b.face && !b.letter) b = { ...b, letter: true, ch: "@" + b.s, k: b.c, c: (it.c && it.c[0]) || "White" };   // an icon bead, from a token
  if (b.letter) {
    const k = px / 2 - 1, d = pathOf(B.unit(it.s), k, px / 2, px / 2), f = F[it.f] || F.poppins;
    const ink = it.m === "engraved" ? shade(hex(b.c), 0.62) : hex(b.k);
    const lineB = `stroke="${shade(hex(b.c), 0.72)}" stroke-width="1.2"`;
    // an icon bead (2026-12-07): the charm's outline on the letter bead's face
    if (B.isIcon(b.ch)) return `<svg viewBox="0 0 ${px} ${px}" width="${px}" height="${px}" aria-hidden="true"><path d="${d}" fill="${hex(b.c)}" ${lineB}/><path d="${pathOf(B.unit(b.ch.slice(1)), px * 0.27, px / 2, px / 2)}" fill="${ink}"/></svg>`;
    return `<svg viewBox="0 0 ${px} ${px}" width="${px}" height="${px}" aria-hidden="true"><path d="${d}" fill="${hex(b.c)}" ${line}/>` +
      `<text x="50%" y="${it.s === "heart" ? 54 : 52}%" dominant-baseline="middle" text-anchor="middle" font-family="&quot;${esc(f.web)}&quot;, sans-serif" font-weight="${f.weight}" font-size="${px * (b.ch.length > 1 ? 0.4 : 0.55)}" fill="${ink}">${esc(b.ch)}</text></svg>`;
  }
  if (b.big) return `<svg viewBox="0 0 ${px} ${px}" width="${px}" height="${px}" aria-hidden="true">${B.bigSvg(b, px, line)}</svg>`;   // a chunky bead, as big as the letters
  const kind = B.SPACERS[b.s].kind, s = Math.round(px * (kind === "flat" ? 0.82 : 0.66) * small), c = hex(b.c);
  let inner;
  if (kind === "flat") inner = `<path d="${pathOf(B.unit(b.s), s / 2 - 1, s / 2, s / 2)}" fill="${c}" ${line}/>`;
  else if (b.s === "rondelle") inner = `<ellipse cx="${s / 2}" cy="${s / 2}" rx="${s * 0.36}" ry="${s / 2 - 1}" fill="${c}" ${line}/>`;
  else if (b.s === "block") inner = `<rect x="1" y="1" width="${s - 2}" height="${s - 2}" rx="${s * 0.18}" fill="${c}" ${line}/>`;
  else if (b.s === "barrel") inner = `<rect x="1" y="${s * 0.14}" width="${s - 2}" height="${s * 0.72}" rx="${s * 0.22}" fill="${c}" ${line}/>`;
  else if (b.s === "gem") { const r = s / 2 - 1, q = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * Math.PI * 2 + Math.PI / 8; return `${(s / 2 + r * Math.cos(a)).toFixed(1)},${(s / 2 + r * Math.sin(a)).toFixed(1)}`; }); inner = `<polygon points="${q.join(" ")}" fill="${c}" ${line}/><path d="M${s * 0.3} ${s / 2}H${s * 0.7}" ${line}/>`; }
  else {
    inner = `<circle cx="${s / 2}" cy="${s / 2}" r="${s / 2 - 1}" fill="${c}" ${line}/>`;
    if (b.s === "ribbed" || b.s === "pumpkin") inner += `<path d="M${s / 2} 1.5V${s - 1.5}M${s * 0.3} 3Q${s * 0.18} ${s / 2} ${s * 0.3} ${s - 3}M${s * 0.7} 3Q${s * 0.82} ${s / 2} ${s * 0.7} ${s - 3}" fill="none" ${line}/>`;
    if (b.s === "pumpkin") inner += `<path d="M${s / 2} 1.5l1 -1.5" stroke="#3a6b2e" stroke-width="2"/>`;
  }
  return `<svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}" aria-hidden="true">${inner}</svg>`;
}
const beadEl = (b, it, px, props = {}) => el("span", { class: "bead-pic", html: beadSvg(b, it, px), ...props });

// a theme's tile: its sample words strung on a little rope
function themeSvg(id) {
  const it = B.fromPreset(id), seq = B.sequence(it).slice(0, 13), W = 180, H = 46;
  let x = 4, out = "";
  const widths = seq.map(b => b.letter ? 18 : (B.SPACERS[b.s].kind === "flat" ? 15 : 12) * (b.small ? 0.7 : 1));
  const total = widths.reduce((s, w) => s + w + 1, 0), k = Math.min(1, (W - 8) / total);
  x = (W - total * k) / 2;
  seq.forEach((b, i) => {
    const w = widths[i] * k, cx = x + w / 2, t = cx / W - 0.5, cy = 18 + 14 * (1 - 4 * t * t) * 0.6;
    const svg = beadSvg(b, it, Math.round(18 * k)).replace("<svg ", `<svg x="${(cx - w / 2).toFixed(1)}" y="${(cy - w / 2).toFixed(1)}" `);
    out += svg; x += w + k;
  });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" aria-hidden="true"><path d="M2 14Q90 ${46} 178 14" fill="none" stroke="${hex(it.r === "Black" ? "Charcoal" : "Sand")}" stroke-width="2"/>${out}</svg>`;
}

// ---------------- drawing the controls ----------------
function render() {
  const it = cur();
  // garland tabs
  const remove = i => { state.items.splice(i, 1); state.cur = Math.min(state.cur, state.items.length - 1); state.sel = -1; changed("all"); };
  $("#tabs").replaceChildren(...state.items.map((x, i) => el("button", { type: "button", class: "tab" + (i === state.cur ? " on" : ""), onclick: () => { state.cur = i; state.sel = -1; changed("all"); } },
    el("i", { style: `background:${hex(x.c[0])}` }), `${i + 1}. ${x.x.trim() || "(no words)"}`,
    state.items.length > 1 ? el("span", { class: "x", role: "button", tabindex: "0", "aria-label": "Remove this garland", onclick: e => { e.stopPropagation(); remove(i); } }, "×") : null)),
    state.items.length < MAX_ITEMS ? el("button", { type: "button", class: "tab add", onclick: addItem }, "+ Add garland") : null);

  // 1 theme
  const groups = [...new Set(Object.values(B.PRESETS).map(p => p.group))];
  $("#themes").replaceChildren(...groups.flatMap(g => [el("div", { class: "group-label" }, g),
    el("div", { class: "theme-tiles" }, ...Object.entries(B.PRESETS).filter(([, p]) => p.group === g).map(([id, p]) =>
      el("button", { type: "button", class: it.p === id ? "on" : "", "aria-pressed": it.p === id ? "true" : "false", onclick: () => pickTheme(id) },
        el("span", { class: "theme-pic", html: themeSvg(id) }), el("b", {}, p.label), el("small", {}, p.sample))))]));
  $("#nowTheme").textContent = it.p ? B.PRESETS[it.p].label : "Your own";

  // 2 words
  if (document.activeElement !== $("#words")) $("#words").value = it.x;
  const seq = B.sequence(it), letters = seq.filter(b => b.letter).length;
  $("#wordsHint").textContent = it.x.trim() ? `${letters} letter bead${letters === 1 ? "" : "s"}. Letters, numbers and symbols (& ! ? ♥ ★) all work; a space gets its own spacer beads.` : "Type a name, a date or a few words.";
  $("#nowWords").textContent = it.x.trim() || "–";
  if (fontPick) fontPick.set(it.f);
  segSet("#size", it.z, k => `${B.SIZES[k].label}<small>${B.SIZES[k].d / 10} cm</small>`);
  segSet("#shape", it.s, k => B.LETTER_SHAPES[k]);
  segSet("#lettering", it.m, k => `${B.LETTERING[k].label}<small>${B.LETTERING[k].hint}</small>`);

  // 3 colours
  state.colourAt = Math.min(state.colourAt, it.c.length - 1);
  $("#beadCols").replaceChildren(...it.c.map((c, i) => el("button", { type: "button", class: "col-chip" + (i === state.colourAt ? " on" : ""), onclick: () => { state.colourAt = i; render(); } },
    el("i", { style: `background:${hex(c)}` }), it.c.length > 1 ? `${i + 1}. ${c}` : c,
    it.c.length > 1 ? el("span", { class: "x", role: "button", "aria-label": `Remove ${c}`, onclick: e => { e.stopPropagation(); it.c.splice(i, 1); state.colourAt = 0; it.p = ""; changed("glide"); } }, "×") : null)),
    it.c.length < 6 ? el("button", { type: "button", class: "col-chip add", onclick: () => { it.c.push(it.c[it.c.length - 1]); state.colourAt = it.c.length - 1; it.p = ""; changed("glide"); } }, "+ another colour") : null);
  $("#beadColHint").textContent = it.c.length > 1 ? `The letter beads take these colours in turn. Pick a colour below for number ${state.colourAt + 1}.` : "Add another colour to make the letter beads take turns.";
  swatches("#beadSwatches", it.c[state.colourAt], n => { it.c[state.colourAt] = n; it.p = ""; changed("glide"); });
  $("#inkBox").hidden = it.m === "engraved";
  swatches("#inkSwatches", it.k, n => { it.k = n; it.p = ""; changed("glide"); });
  $("#nowColour").textContent = `${it.c.join(" / ")}${it.m === "engraved" ? "" : ", " + it.k.toLowerCase() + " letters"}`;

  // 4 spacers
  for (const [key, id, max] of [["b", "#slotsB", B.MAX_SLOTS], ["e", "#slotsE", B.MAX_ENDS], ["g", "#slotsG", B.MAX_SLOTS]]) {
    const list = it[key], open = state.slot && state.slot.k === key ? state.slot.i : -1;
    $(id).replaceChildren(
      key === "b" && !list.length ? el("p", { class: "hint", style: "margin:0 0 6px" }, "None: the letters sit side by side, like a giant friendship bracelet. Press + to add beads between them.") : null,
      el("div", { class: "slots" }, ...list.map((t, i) => el("button", { type: "button", class: "slot" + (i === open ? " on" : ""), title: describeToken(t), onclick: () => { state.slot = open === i ? null : { k: key, i }; render(); } }, beadEl(B.parseToken(t), it, 34))),
        list.length < max ? el("button", { type: "button", class: "slot add", "aria-label": "Add a bead", onclick: () => { list.push(list[list.length - 1] || "ball.White"); state.slot = { k: key, i: list.length - 1 }; it.p = ""; changed("new"); } }, "+") : null),
      key === "b" && list.length ? el("button", { type: "button", class: "btn ghost small", onclick: () => { it.b = []; state.slot = null; it.p = ""; changed("glide"); } }, "No beads between letters") : null,
      open >= 0 ? beadEditor(B.parseToken(list[open]), b => { list[open] = B.token(b); it.p = ""; changed("glide"); }, list.length > (key === "b" ? 0 : 0) ? () => { list.splice(open, 1); state.slot = null; it.p = ""; changed("glide"); } : null) : null);
  }
  $("#nowSpacers").textContent = `${it.b.length ? it.b.length + " between" : "none between"}, ${it.e.length} each end`;

  // 5 rope
  $("#ropes").replaceChildren(...B.ROPES.map(([n, h]) => el("button", { type: "button", class: n === it.r ? "on" : "", title: n, "aria-label": `${n} rope`, style: `background-color:${h}`, onclick: () => { it.r = n; it.p = ""; changed("glide"); } })));
  segSet("#ends", it.t, k => B.ENDS[k]);
  $("#nowRope").textContent = `${it.r}, ${B.ENDS[it.t].toLowerCase()}`;

  // 6 order
  const n = state.items.length;
  $("#orderCount").textContent = `${n} garland${n > 1 ? "s" : ""}`;
  $("#orderList").replaceChildren(...state.items.map((x, i) => el("button", { type: "button", class: "order-row" + (i === state.cur ? " on" : ""), onclick: () => { state.cur = i; state.sel = -1; changed("all"); steps.open("stepWords"); } },
    el("i", { style: `background:${hex(x.c[0])}` }),
    el("span", {}, el("b", {}, `${i + 1}. ${x.x.trim() || "(no words)"}`), el("small", {}, SAMPLER ? B.describe(x) : `${B.describe(x)} · ${money(B.price(x))}`)),
    el("span", { class: "edit" }, i === state.cur ? "Editing" : "Edit"))));
  $("#addItem2").hidden = n >= MAX_ITEMS;

  // the bead strip under the view, and the one-bead editor
  $("#strip").replaceChildren(...seq.map((b, i) => el("button", { type: "button", class: "strip-bead" + (i === state.sel ? " on" : "") + (b.custom ? " custom" : ""), title: b.letter && !b.face ? `Letter ${b.ch}` : describeToken(tokOf(b)), onclick: () => selectBead(i === state.sel ? -1 : i) }, beadEl(b, it, 30))));
  const sb = seq[state.sel];
  $("#beadEdit").hidden = !sb;
  if (sb) {
    const reset = () => { delete it.o[state.sel]; changed("glide"); };
    $("#beadEdit").replaceChildren(
      el("div", { class: "be-head" }, el("b", {}, sb.letter && !sb.face ? `Letter bead "${sb.ch}"` : `Bead ${state.sel + 1}: ${describeToken(tokOf(sb))}`),
        sb.custom ? el("button", { type: "button", class: "link", onclick: reset }, "Back to the pattern") : null,
        el("button", { type: "button", class: "link", onclick: () => selectBead(-1) }, "Done")),
      sb.letter && !sb.face ? el("div", {}, el("div", { class: "label" }, "This letter bead's colour"), swatchRow(sb.c, nm => { it.o[state.sel] = nm; changed("glide"); }))
        : beadEditor(sb.face ? B.parseToken(B.token({ s: sb.s, c: sb.tc, face: true })) : sb, b => { it.o[state.sel] = B.token(b); changed("glide"); }, null));
  }

  // price, length, warnings
  const lay = B.layout(it, { shape: it.s }), tot =state.items.reduce((s, x) => s + B.price(x), 0);
  $("#meta").replaceChildren(SAMPLER ? el("b", {}, "Coming soon") : el("b", {}, money(B.price(it))), ` · ${seq.length} beads, ${(lay.run / 10).toFixed(0)} cm of beads (about ${((lay.run + 2 * B.TAIL) / 1000).toFixed(1)} m with the rope ends)`);
  $("#barSum").replaceChildren(el("b", {}, SAMPLER ? "Coming soon" : money(tot)), ` · ${n} garland${n > 1 ? "s" : ""}`);
  const warn = [];
  if (!it.x.trim()) warn.push("Add some words in step 2.");
  if (lay.run > 2600) warn.push("That's a long garland (over 2.6 m of beads). Fine to order, it just takes a while to print!");
  $("#warn").hidden = !warn.length; $("#warn").textContent = warn.join(" ");
}
// a garland bead back to its token (an icon bead keeps its icon colour in tc)
const tokOf = b => B.token(b.face && b.letter ? { s: b.s, c: b.tc, face: true } : b);
function describeToken(t) { const b = B.parseToken(t); return `${b.big ? "chunky " : b.small ? "small " : ""}${b.c.toLowerCase()} ${B.SPACERS[b.s].label.toLowerCase()}${b.face ? " on a letter bead" : ""}${b.big && B.DETAIL[b.s] && b.k !== b.c ? ` with ${b.k.toLowerCase()} details` : ""}`; }
function segSet(id, value, label) {
  const box = $(id);
  if (!box.dataset.built) { box.dataset.built = 1; box.querySelectorAll("button").forEach(b => b.onclick = () => box.dispatchEvent(new CustomEvent("pick", { detail: b.dataset.v }))); }
  box.querySelectorAll("button").forEach(b => { b.classList.toggle("on", b.dataset.v === value); b.innerHTML = label(b.dataset.v); });
}
function swatchRow(now, pick) {
  return el("div", { class: "swatches" }, ...B.COLOURS.map(([n, h]) => el("button", { type: "button", class: n === now ? "on" : "", title: n, "aria-label": n, style: `background-color:${h}`, onclick: () => pick(n) })));
}
function swatches(id, now, pick) { $(id).replaceChildren(...swatchRow(now, pick).children); }
// a spacer bead's shape, colour and size; remove (optional) takes it out of the pattern
function beadEditor(b, done, remove) {
  const it = cur(), flat = B.SPACERS[b.s].kind === "flat", only = B.SPACERS[b.s].only;
  // another shape: the size stays if the new shape comes in it, and a shape with details (a cane, a gingerbread) that the
  // bead wasn't already brings its own colours
  const toShape = (k, s) => { const big = s.only === "big" || (b.big && s.kind === "flat"), d = big && B.DETAIL[k];
    return { ...b, s: k, big, small: big ? false : b.small, face: !big && b.face && s.kind === "flat", ...(d && k !== b.s ? { c: d[0], k: d[1] } : {}) }; };
  return el("div", { class: "bead-editor" },
    el("div", { class: "label" }, "Shape"),
    el("div", { class: "shape-pick" }, ...Object.entries(B.SPACERS).map(([k, s]) => el("button", { type: "button", class: k === b.s ? "on" : "", onclick: () => done(toShape(k, s)) },
      beadEl({ ...toShape(k, s), small: false }, it, 28), s.label))),
    el("div", { class: "be-row" }, el("div", { class: "label" }, "Colour"),
      only ? null : el("div", { class: "seg mini" }, el("button", { type: "button", class: b.small || b.face || b.big ? "" : "on", onclick: () => done({ ...b, small: false, face: false, big: false }) }, "Full size"), el("button", { type: "button", class: b.small ? "on" : "", onclick: () => done({ ...b, small: true, face: false, big: false }) }, "Small"),
        // chunky (2026-12-10): the shape as big and as thick as the letter beads
        flat ? el("button", { type: "button", class: b.big ? "on" : "", onclick: () => done({ ...b, small: false, face: false, big: true, k: b.big ? b.k : (B.DETAIL[b.s] || [])[1] }) }, "Chunky") : null,
        // like the letters (2026-12-07): the icon on a bead the same shape, size and colour as the letter beads
        flat ? el("button", { type: "button", class: b.face ? "on" : "", onclick: () => done({ ...b, small: false, face: true, big: false }) }, "Like the letters") : null)),
    swatchRow(b.c, n => done({ ...b, c: n })),
    b.big && B.DETAIL[b.s] ? el("div", {}, el("div", { class: "label" }, { cane: "Stripes", ginger: "Icing" }[b.s] || "Decorations"), swatchRow(b.k, n => done({ ...b, k: n }))) : null,
    b.big ? el("p", { class: "hint" }, "Chunky beads are as big and as thick as the letter beads.") : null,
    remove ? el("button", { type: "button", class: "btn ghost small", onclick: remove }, "Remove this bead") : null);
}

// ---------------- the 3D view ----------------
const layoutOf = it => B.layout(it, { font: F[it.f], shape: it.s, lettering: it.m, letterMesh: B.letterMesh });
let drawTicket = 0;
async function draw3d(animate) {
  if (!view) return;
  const it = cur(), ticket = ++drawTicket, f = F[it.f];
  try { await document.fonts.load(`${f.weight} 60px "${f.web}"`, it.x || "A"); } catch { }
  if (ticket !== drawTicket) return;
  const lay = layoutOf(it);
  view.set({
    run: lay.run, tail: 60 + B.SIZES[lay.size].d * 0.5, ropeColor: (B.ROPES.find(r => r[0] === it.r) || B.ROPES[0])[1], ropeR: B.ROPE / 2, ends: it.t, animate,
    loop: it.t === "loop" ? { ...B.hangLoop(lay.size), color: B.colourHex(B.loopColour(it)) } : null,
    beads: lay.beads.map((b, i) => ({
      at: b.at, len: b.len, spin: b.letter || B.SPACERS[b.s].kind === "flat" ? 0 : ((i * 2.39) % 1.2) - 0.6,
      parts: b.parts.map(p => ({ mesh: p.mesh, smooth: p.role === "bead" && !p.flat, gloss: p.role === "ink" ? (it.m === "sculpted" ? 0.4 : 0.15) : 0.32,
        color: p.role === "ink" ? (it.m === "engraved" && b.letter ? shadeHex(hex(b.c), 0.62) : hex(b.k)) : p.role === "groove" ? shadeHex(hex(b.c), 0.7) : hex(b.c) })),
    })),
  });
  view.pick(state.sel);
}
function selectBead(i) { state.sel = i; render(); if (view) view.pick(i); if (i >= 0) { const s = $("#strip").children[i]; if (s) s.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }); } }

// ---------------- changes ----------------
// how the view moves: "all" threads the whole garland again, "new" threads on what's new, "glide" just moves
let lastLen = 0;
function changed(how = "glide") {
  const it = cur(), len = B.sequence(it).length;
  if (len !== lastLen && Object.keys(it.o).length && how !== "all") { it.o = {}; toast("The beads you changed one at a time went back to the pattern"); }
  if (state.sel >= len) state.sel = -1;
  render(); draw3d(how === "all" ? "all" : how === "new" || len > lastLen ? "new" : false); save();
  lastLen = len;
}
function pickTheme(id) {
  const it = cur(), keep = it.x;
  state.items[state.cur] = B.fromPreset(id, keep);
  state.sel = -1; state.slot = null; state.colourAt = 0;
  if (fontPick) fontPick.set(cur().f);
  changed("all");
  toast(`${B.PRESETS[id].label}: change anything you like`);
}
function addItem() {
  if (state.items.length >= MAX_ITEMS) return;
  const it = cur(), copy = B.clean(JSON.parse(JSON.stringify(it)), F);
  copy.x = ""; copy.o = {};
  state.items.push(copy); state.cur = state.items.length - 1; state.sel = -1;
  changed("all"); steps.open("stepWords"); $("#words").focus();
  toast(`Garland ${state.items.length} added: type its words`);
}

// ---------------- codes ----------------
const designNow = () => ({ n: state.orderName || "", g: state.items });
const summary = () => state.items.map((t, i) => `${i + 1}. ${B.describe(t)}`).join(" | ");
function askName() {
  if (state.items.some(t => !t.x.trim())) { toast("One of your garlands has no words yet"); steps.open("stepWords"); return; }
  $("#orderName").value = state.orderName || ""; $("#nameErr").textContent = "";
  $("#nameSummary").textContent = `Your order (${money(state.items.reduce((s, x) => s + B.price(x), 0))}): ${summary()}`;
  $("#nameDlg").showModal(); $("#orderName").focus();
}
function nameDone() {
  const v = $("#orderName").value.trim();
  if (!v) { $("#nameErr").textContent = "Please add your name or eBay username."; $("#orderName").focus(); return; }
  state.orderName = v; save(); $("#nameDlg").close(); showCode();
}
async function showCode() {
  const code = await B.encode(designNow(), F);
  $("#codeText").textContent = code;
  $("#codeSummary").textContent = `Order for ${state.orderName}: ${summary()}`;
  history.replaceState(null, "", "#" + code);
  $("#codeDlg").showModal();
}
async function copy(text, msg) {
  try { await navigator.clipboard.writeText(text); toast(msg); }
  catch { const r = document.createRange(); r.selectNodeContents($("#codeText")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast("Selected: press copy on your keyboard"); }
}
async function openCode(text) {
  const d = await B.decode(text, F);
  state.items = d.g; state.cur = 0; state.sel = -1;
  if (d.n) state.orderName = d.n;
  lastLen = 0; changed("all");
}

let toastTimer = 0;
function toast(t) { const x = $("#toast"); x.textContent = t; x.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => x.hidden = true, 2600); }
function save() { try { localStorage.setItem("rt3d-bead-designer", JSON.stringify({ items: state.items, cur: state.cur, orderName: state.orderName })); } catch { } }

async function init() {
  steps = Picker.steps();
  try { view = Bead3D.create($("#view")); } catch { view = null; }
  if (!view) $("#loading").textContent = "Your browser can't show 3D, but you can still make your code.";
  else view.onPick(i => selectBead(i === state.sel ? -1 : i));
  document.querySelectorAll(".view-btns [data-view]").forEach(b => b.onclick = () => view && view.view(b.dataset.view));
  $("#threadIt").onclick = () => { if (view) { view.thread(); } };
  let loaded = false;
  if (location.hash.includes("RTB1")) { try { await openCode(decodeURIComponent(location.hash)); loaded = true; } catch { } }
  if (!loaded) {
    try {
      const s = JSON.parse(localStorage.getItem("rt3d-bead-designer") || "null");
      if (s && Array.isArray(s.items) && s.items.length) { state.items = s.items.slice(0, MAX_ITEMS).map(x => B.clean(x, F)); state.cur = s.cur | 0; state.orderName = s.orderName || ""; }
    } catch { }
    if (!state.items.length) state.items = [B.fromPreset(B.DEFAULT_PRESET)];
    state.cur = Math.min(Math.max(state.cur, 0), state.items.length - 1);
  }
  // the controls that don't change shape
  $("#words").addEventListener("input", e => { const it = cur(); it.x = e.target.value.slice(0, B.MAX_CHARS); changed("new"); if (fontPick) fontPick.refresh(); });
  for (const [id, key, how] of [["#size", "z", "all"], ["#shape", "s", "glide"], ["#lettering", "m", "glide"], ["#ends", "t", "glide"]])
    $(id).addEventListener("pick", e => { cur()[key] = e.detail; if (key !== "z") cur().p = ""; changed(how); });
  fontPick = Picker.fonts({ groups: Picker.groupsOf(F), value: cur().f, sample: () => (cur().x.trim() || "Name").slice(0, 14), onPick: k => { cur().f = k; changed("glide"); }, label: "Letter font" });
  $("#fontBox").append(fontPick.root);
  $("#addItem2").onclick = addItem;
  $("#getCode").onclick = askName;
  $("#nameOk").onclick = nameDone;
  $("#nameBack").onclick = () => $("#nameDlg").close();
  $("#orderName").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); nameDone(); } });
  $("#copyCode").onclick = () => copy($("#codeText").textContent, "Code copied");
  $("#copyLink").onclick = () => copy(location.href.split("#")[0] + "#" + $("#codeText").textContent, "Link copied");
  $("#closeCode").onclick = () => $("#codeDlg").close();
  $("#openCode").onclick = () => { $("#loadText").value = ""; $("#loadErr").textContent = ""; $("#loadDlg").showModal(); $("#loadText").focus(); };
  $("#loadCancel").onclick = () => $("#loadDlg").close();
  $("#loadOk").onclick = async () => { try { await openCode($("#loadText").value); $("#loadDlg").close(); toast("Design opened"); } catch (e) { $("#loadErr").textContent = "Can't open that: " + e.message; } };
  render();                                                          // the page shows straight away; fonts follow
  await Picker.loadFonts(Object.values(F));
  lastLen = 0; changed("all");
}
init();
