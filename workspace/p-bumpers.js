// Made by shopify-theme/gen-v2.mjs from customiser-v2: edit the files there, not this one.
// ---- product.js ----
// Bottle bumpers for the RT3D workspace (customiser v2, 2026-12-11). The name slides round the bottle. The bumper's shape,
// the letters and the knit come from Bumper Studio's engine.js, BBZ1- codes from code.js. x is mm round the bumper.
// prices: a copy of the shop's on 2026-12-11, in cents, for this preview only
"use strict";

const Product = (() => {
  const F = DesignCode.FONTS, { ICON } = Shapes, NONE = { x: 0, y: 0, a: 0 }, MAX = 30, copy = x => JSON.parse(JSON.stringify(x)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const PRICES = { "yeti-36oz": 1345, "yeti-46oz": 1345, "yeti-64oz": 1745, "yeti-half-gallon": 1745, "stanley-30-40oz": 1345 }, isMug = id => String(id).startsWith("mug-"), sku = b => `BBZ-${b.p}${b.w === "knit" ? "-KNIT" : ""}`, priceOf = b => isMug(b.p) ? NaN : Shapes.price(sku(b), PRICES[b.p] || 1295), money = c => Number.isFinite(c) ? Shapes.money(c) : "Price in chat";
  // the biggest and smallest letters a boot takes (the same rule as the step-by-step designer)
  const maxZ = b => isMug(baseOf(b.p).id) ? Math.max(6, Math.min(22, Math.floor((prof(b).bandHi - prof(b).bandLo + 0.6) / 0.72 * 2) / 2)) : 22, minZ = b => Math.min(10, maxZ(b) - 4);
  let colours = [], bases = []; const known = n => colours.some(c => c[0] === n), hex = n => (colours.find(c => c[0] === n) || colours[0])[1], pick = (...n) => n.find(known) || colours[0][0], baseOf = id => bases.find(b => b.id === id) || bases[0], brandFont = b => DesignCode.BRAND_FONT[b.brand] || "block";
  // the name's colour when none is chosen: the same rule as the live designer
  const nameColour = b => b.s === "e" ? b.c : b.s === "t" && (!b.k || b.k === b.c) ? (b.c === "Lumi White" ? "Black" : "Lumi White") : (b.k || b.c);
  const fontOf = l => `${F[l.f].weight}|${F[l.f].web}`, profs = new Map(), prof = b => { if (!profs.has(b.p)) profs.set(b.p, Engine.makeProfile(baseOf(b.p).prof)); return profs.get(b.p); }, midOf = P => (P.bandLo + P.bandHi) / 2;
  const newLine = (b, x = "") => ({ x, f: brandFont(baseOf(b.p)), z: Math.min(16, maxZ(b)), a: 0, u: 0, r: 1, g: 0.4 }), lineOf = (b, i) => b.t[i] || { ...newLine(b), f: b.t[0] ? b.t[0].f : brandFont(baseOf(b.p)), z: b.t[0] ? b.t[0].z : 16, a: ((b.t[0] ? b.t[0].a : 0) + 360) % 360 - 180 };
  const item = (l, P, o = {}) => ({ type: "text", text: l.x, font: fontOf(l), size: l.z, angle: 0, z: midOf(P), repeat: 1, gap: l.g, ...o }), design = (b, items) => ({ style: b.s === "r" ? "emboss" : b.s === "t" ? "inlay" : "engrave", depth: b.s === "r" ? 1 : 0.8, angled: true, sink: 0, under: {}, items });
  // ids: n0 and n1 are the lines, n0x1 the same name again further round
  const idx = id => id && id[0] === "n" ? +id[1] : -1, again = id => +(String(id).split("x")[1] || 0), R2 = P => P.R * Math.PI / 180;
  const poseOf = (b, id) => { if (id === "base") return { ...NONE, s: 1 }; const i = idx(id); if (i < 0) return null; const l = lineOf(b, i), P = prof(b); if (again(id) >= l.r) return null; let a = l.a + again(id) * 360 / l.r; if (a > 180) a -= 360; return { x: a * R2(P), y: l.u, a: 0, s: 1 }; };

  const meter = document.createElement("canvas").getContext("2d"), wide = (l, x) => Engine.drawText(meter, x, fontOf(l), l.z, l.g, 0, 0, true), capOf = l => { meter.font = `${F[l.f].weight} ${l.z}px "${F[l.f].web}"`; return meter.measureText("H").actualBoundingBoxAscent || l.z * 0.72; };
  const ready = b => Promise.all(b.t.map(l => document.fonts.load(`${F[l.f].weight} 40px "${F[l.f].web}"`, l.x || "Name").catch(() => { })));
  // the engine stands the bumper on its floor with the front at -y; here up is y and the front looks at you
  const stand = (m, mid, out) => { const v = new Float32Array(m.verts.length); for (let i = 0; i < v.length; i += 3) { let x = m.verts[i], z = -m.verts[i + 1]; if (out) { const r = Math.hypot(x, z), k = Math.min(r, out(m.verts[i + 2])) / r; x *= k; z *= k; } v[i] = x; v[i + 1] = m.verts[i + 2] - mid; v[i + 2] = z; } return { verts: v, tris: m.tris }; };
  const loose = pos => ({ verts: pos, tris: Uint32Array.from({ length: pos.length / 3 }, (_, i) => i) });
  // a clear bottle standing in it, so you can see what it goes on
  function bottle(P) { const r = P.floorOut + (P.R - P.floorOut) * 0.3, pts = [[r * 0.97, P.floorTop], [r, P.floorTop + 2], [r, P.H + r * 0.95], [r * 0.93, P.H + r * 1.12], [r * 0.7, P.H + r * 1.26]], verts = [], tris = [], N = 64; pts.forEach(([q, z]) => { for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI; verts.push(q * Math.sin(a), z - midOf(P), q * Math.cos(a)); } }); for (let j = 0; j + 1 < pts.length; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N; tris.push(a, b, b + N, a, b + N, a + N); } return { verts, tris }; }

  async function build(b) {
    await ready(b); const P = prof(b), mid = midOf(P), sunk = b.s !== "r", R = P.R, used = b.t.map((l, i) => i).filter(i => b.t[i].x.trim()), kid = b.w === "knit" ? JSON.stringify([b.p, b.t.map(l => [l.x.trim(), l.f, l.z, l.a, l.u, l.r, l.g])]) : "";
    const body = Shapes.keep("body" + b.p, () => stand(loose(Engine.lathe(P, 160)), mid)), glass = Shapes.keep("glass" + b.p, () => bottle(P));
    const knit = kid && Shapes.keep("knit" + kid, () => { const k = Engine.knitShell(design(b, used.map(i => item(b.t[i], P, { text: b.t[i].x.trim(), angle: b.t[i].a, z: mid + b.t[i].u, repeat: b.t[i].r }))), P, 0.6, 0.4, true); return k ? stand(k, mid) : null; });
    const all = Shapes.keep("mask" + b.p, () => Shapes.rect(2 * Math.PI * R - 1, P.H, 0.1)), col = Shapes.rgb(hex(b.c)), clear = (colours.find(c => c[0] === b.c) || [])[2] ? 0.62 : 1, ink = b.s === "e" ? Shapes.rgb(Shapes.darker(hex(b.c), 0.6)) : Shapes.rgb(hex(nameColour(b)));
    const parts = [{ id: "glass", kind: "scene", fixed: true, key: b.p, bake: NONE, pose: { ...NONE, s: 1 }, top: 0, face: 0, list: [{ name: "glass", key: Shapes.idOf(glass), mesh: glass, color: Shapes.rgb("#9fb4c4"), alpha: 0.2 }] },
      { id: "base", kind: "base", fixed: true, key: b.p, mask: all, top: 0, face: R, bake: NONE, pose: { ...NONE, s: 1 }, grips: {}, list: [{ name: "body", key: Shapes.idOf(body), mesh: body, color: col, alpha: clear }, knit && { name: "knit", key: Shapes.idOf(knit), mesh: knit, color: col }].filter(Boolean) }];
    for (const i of used) {
      const l = b.t[i], x = l.x.trim(), cell = 0.2, w = wide(l, x), cap = capOf(l);
      const mesh = Shapes.keep(["n", b.p, b.s, x, l.f, l.z, l.g].join("|"), () => { const m = Engine.buildParts(design(b, [item(l, P, { text: x })]), P, cell).wall; return m && m.verts.length ? stand(m, mid, sunk ? z => P.outerAt(Math.max(0, z)) + 0.08 : null) : null; }); if (!mesh) continue;
      const mask = Shapes.keep(["nm", x, l.f, l.z, l.g].join("|"), () => Shapes.rect(Math.min(w + 3, 2 * Math.PI * R - 4), cap * 1.5, 0.8));
      for (let k = 0; k < l.r; k++) parts.push({ id: `n${i}${k ? "x" + k : ""}`, kind: "line", text: String(i), round: true, fixed: k > 0, mm: l.z, key: [x, l.f, b.s].join("|"), top: 0, face: R + (sunk ? 0.1 : 1), mask, on: mask, bake: NONE, pose: poseOf(b, `n${i}${k ? "x" + k : ""}`), grips: k ? {} : { size: "scale" }, list: [{ name: "k", key: Shapes.idOf(mesh), mesh, color: ink }] });
    }
    return { parts, wrap: R, w: R * 2.75, h: P.H, unit: P.H * 1.6, low: -mid - R * 0.26, high: P.H - mid + R * 0.75, face: R, mid: 0, ground: { floorY: -mid }, reach: R * 1.8, still: true, leanIn: 1.12 };
  }

  // ---- moving the name: anywhere round, and up and down as far as the flat of the wall goes ----
  const room = (b, l) => { const P = prof(b), half = (P.bandHi - P.bandLo) / 2, cap = l.z * 0.72; return Math.min(6, Math.max(0, half + 0.3 - cap / 2)); };
  const snapTo = (b, id, q) => { const l = lineOf(b, idx(id)), m = room(b, l); return { pose: { ...q, y: clamp(q.y, -m, m), a: 0 } }; };
  function place(b, id, q) { const l = b.t[idx(id)], z = clamp(Math.round(l.z * (q.s || 1) * 2) / 2, minZ(b), maxZ(b)); l.z = z; const m = room(b, l); let a = Math.round(q.x / R2(prof(b))); a = ((a + 180) % 360 + 360) % 360 - 180; l.a = a; l.u = Math.round(clamp(q.y, -m, m) * 10) / 10; return { ...q, y: l.u, a: 0, s: 1 }; }
  const sizeRange = (b, id) => { const z = b.t[idx(id)].z; return [minZ(b) / z, maxZ(b) / z]; };
  function line(b, f) {
    const l = lineOf(b, +f), x = l.x, lead = x.length - x.trimStart().length, chars = Emotes.split(x.trim()), full = wide(l, x.trim()), at = []; let u = 0, s = ""; for (const c of chars) { const v = -full / 2 + (s ? wide(l, s) + l.g : 0); for (let k = 0; k < c.length; k++) at[u++] = v; s += c; } at[u] = chars.length ? full / 2 : 0; const cap = capOf(l), sp = cap * 0.4;
    return { length: x.length, at: i => { const j = i - lead; return j < 0 ? at[0] + j * sp : j > u ? at[u] + (j - u) * sp : at[j]; }, y: 0, up: cap * 0.78, down: cap * 0.72, z: prof(b).R + 1 };
  }
  // a picture held over the bumper goes into the nearest name
  function aim(b, what, x, y) {
    const P = prof(b), turn = 2 * Math.PI * P.R; let best = null; b.t.forEach((l, i) => { if (!l.x.trim()) return; const q = poseOf(b, "n" + i), d = x - q.x - Math.round((x - q.x) / turn) * turn; if (!best || Math.abs(d) < Math.abs(best.d)) best = { i, d, q }; });
    if (!best) return { f: 0, at: 0, part: "base", words: "Drop it here" }; const L = line(b, best.i), chars = Emotes.split(b.t[best.i].x); let at = 0, k = 1e9; for (let i = 0, u = 0; i <= chars.length; u += (chars[i] || "").length, i++) { const inside = i && i < chars.length && chars[i] !== " " && chars[i - 1] !== " ", v = Math.abs(L.at(u) - best.d) + (inside ? L.up * 1.4 : 0); if (v < k) { k = v; at = u; } }
    const X = best.q.x + L.at(at); return { f: best.i, at, line: [[X, best.q.y - L.down], [X, best.q.y + L.up]], words: "Drop it into the name" };
  }
  const put = (b, f, at, e) => { const l = b.t[f]; if (l.x.length + e.length > MAX) return null; l.x = l.x.slice(0, at) + e + l.x.slice(at); return "n" + f; }, land = (b, what, a) => { const id = put(b, a.f, a.at, what.e); return id && { id }; };
  function add(b, e, on) { const i = Math.max(0, idx(on)), x = b.t[i].x.trimEnd(); b.t[i].x = x; return put(b, i, x.length, x && !Emotes.find(Emotes.split(x).pop()) ? " " + e : e); }
  const drop = (b, id) => { const i = idx(id); if (b.t.length > 1) b.t.splice(i, 1); else b.t[0].x = ""; };

  // ---- toolbars ----
  let cur = null; const styleName = { e: "Engraved", r: "Raised", t: "Two-colour" };
  const setBottle = (t, v) => { const was = brandFont(baseOf(t.p)), now = brandFont(baseOf(v)); t.p = v; for (const l of t.t) { if (l.f === was) l.f = now; l.z = Math.min(l.z, maxZ(t)); const m = room(t, l); l.u = clamp(l.u, -m, m); } };
  const bottlePanel = () => ({ type: "choice", label: "Which bottle or mug", items: bases.map(x => ({ v: x.id, text: `${x.brand} ${x.size}`, small: money(priceOf({ p: x.id })) })), get: () => cur.p, set: setBottle, geo: true });
  const stylePanel = () => ({ type: "choice", label: "The name", items: [["e", "Engraved", "Cut into the bumper"], ["r", "Raised", "Stands out, in any colour"], ["t", "Two-colour", "Flush, in a second colour"]].map(([v, text, small]) => ({ v, text, small })), get: () => cur.s, set: (t, v) => { t.s = v; t.k = v === "e" ? "" : nameColour(t); }, geo: true });
  const nameColours = () => ({ type: "colours", label: "The name", list: colours.filter(c => cur.s === "r" || c[0] !== cur.c), get: () => nameColour(cur), set: (t, v) => { t.k = v; } });
  function tools(b, id) {
    cur = b; if (id === "base") return [{ id: "colour", label: "Colour", first: true, dot: hex(b.c), panel: [{ type: "colours", label: "Bumper", get: () => cur.c, set: (t, v) => { t.c = v; } }] }, { id: "knit", label: "Wall", icon: ICON.knit, panel: [{ type: "choice", label: "The wall", items: [{ v: "", text: "Smooth" }, { v: "knit", text: "Knitted", small: "A cable-knit look round the names" }], get: () => cur.w || "", set: (t, v) => { t.w = v; }, geo: true }] }, { id: "style", label: "Name style", icon: ICON.font, panel: [stylePanel()] }, { id: "bottle", label: "Bottle", icon: ICON.bottle, panel: [bottlePanel()] }];
    const i = idx(id), l = b.t[i]; if (!l) return []; const set = fn => (t, v) => fn(t.t[i], v, t), other = !(b.t[1 - i] && b.t[1 - i].x.trim());
    return [{ id: "edit", label: "Type", icon: ICON.edit, act: "edit", field: String(i) }, { id: "font", label: "Font", icon: ICON.font, panel: [{ type: "fonts", groups: Shapes.groups(Object.keys(F)), sample: l.x.trim() || "Name", get: () => cur.t[i].f, set: set((q, v) => { q.f = v; }), geo: true }] },
      { id: "style", label: "Style", icon: ICON.border, panel: [stylePanel()] }, b.s !== "e" && { id: "ink", label: "Colour", dot: hex(nameColour(b)), panel: [nameColours()] },
      { id: "round", label: "Repeat", icon: ICON.turn, panel: [{ type: "choice", label: "How many times round", items: [1, 2, 3, 4].map(v => ({ v, text: ["Once", "Twice", "3 times", "4 times"][v - 1] })), get: () => cur.t[i].r, set: set((q, v) => { q.r = v; }), geo: true }, { type: "range", label: "Space between letters", min: 0, max: 4, step: 0.2, get: () => cur.t[i].g, set: set((q, v) => { q.g = v; }), words: v => `${v} mm`, geo: true }, { type: "button", text: "Put it at the front", set: set(q => { q.a = 0; q.u = 0; }) }] },
      other && { id: "second", label: "Add a name", icon: ICON.lines, act: "edit", field: String(1 - i) }, { id: "delete", label: "Remove", act: "delete" }].filter(Boolean);
  }

  const blank = () => { const p = (bases.find(x => x.id === "owala-32oz") || bases[0]).id, b = { p, c: pick("Blue"), s: "e", k: "", w: "", t: [] }; b.t = [newLine(b)]; return b; };
  function tidy(it) { it = { ...it, c: (({ Lavender: "Violet", "Pastel Rose": "Peach", Bubblegum: "Pink" })[it.c] || it.c), k: (({ Lavender: "Violet", "Pastel Rose": "Peach", Bubblegum: "Pink" })[it.k] || it.k) }; const b = { p: baseOf(it.p).id, c: known(it.c) ? it.c : blank().c, s: ["r", "t"].includes(it.s) ? it.s : "e", k: known(it.k) ? it.k : "", w: it.w === "knit" ? "knit" : "", t: [] }; b.t = (Array.isArray(it.t) ? it.t : []).slice(0, 2).map(l => ({ x: String(l.x || "").slice(0, MAX), f: F[l.f] ? l.f : "block", z: clamp(+l.z || 16, minZ(b), maxZ(b)), a: +l.a || 0, u: clamp(+l.u || 0, -6, 6), r: clamp(l.r | 0 || 1, 1, 4), g: l.g === undefined ? 0.4 : +l.g })); if (!b.t.length) b.t = [newLine(b)]; return b; }
  async function check(b) {
    await ready(b); const P = prof(b), out = [];
    for (const l of b.t) { const x = l.x.trim(); if (!x) continue; if (wide(l, x) * l.r > 2 * Math.PI * P.R * 0.92) out.push(`"${x}" is too long to fit ${l.r > 1 ? l.r + " times " : ""}round this bumper: try smaller letters.`); const cap = l.z * 0.72, z = midOf(P) + l.u; if (z + cap / 2 > P.bandHi + 0.3 || z - cap / 2 < P.bandLo - 0.3) out.push(`"${x}" runs off the flat part of the wall: try smaller letters.`); }
    // two names on the same bit of wall: each copy of one against each copy of the other
    const [p, q] = b.t.filter(l => l.x.trim()), turn = 2 * Math.PI * P.R;
    if (p && q && Math.abs(p.u - q.u) < (p.z + q.z) * 0.36) { const gap = (wide(p, p.x.trim()) + wide(q, q.x.trim())) / 2; for (let i = 0; i < p.r; i++) for (let j = 0; j < q.r; j++) { const d = (p.a + i * 360 / p.r - q.a - j * 360 / q.r) * R2(P); if (!out.length && Math.abs(d - Math.round(d / turn) * turn) < gap) out.push(`"${p.x.trim()}" and "${q.x.trim()}" land on top of each other. Slide one round, or repeat it fewer times.`); } }
    return out;
  }
  return { base: "base", storeKey: "rt3d-v2-bumpers", view: { yaw: 0.12, pitch: 0.2 }, settles: "apart", tilt: [0, 0], inserts: true, textMax: MAX, maxItems: 6, stepMm: 1,
    init: async () => { const d = await Shapes.readData(); colours = d.colours; bases = d.bases; await Shapes.loadFonts(Object.keys(F)); }, colours: () => colours, blank, starter: () => { const b = blank(); b.c = pick("Teal", "Turquoise", "Blue"); b.s = "r"; b.k = pick("Lumi White", "White"); b.t[0].x = "Imogen ⚽"; return b; }, tidy, another: b => { const n = copy(b); n.t = [{ ...n.t[0], x: "" }]; return n; },
    encode: (n, b) => DesignCode.encode({ n, b: b.map(x => ({ ...x, k: nameColour(x), w: x.w || "" })) }), decode: async s => { const d = await DesignCode.decode(s); return { n: d.n, items: d.b.slice(0, 6).map(tidy) }; },
    build, poseOf, snapTo, place, sizeRange, sizeWords: (b, id, s = 1) => id === "base" ? "" : `${Math.round(b.t[idx(id)].z * s * 0.72 * 10) / 10} mm letters`, has: (b, id) => id === "base" || !!(b.t[idx(id)] && b.t[idx(id)].x.trim()), line, check,
    text: (b, f) => b.t[+f] ? b.t[+f].x : "", setText: (b, f, v) => { if (!b.t[+f]) b.t[+f] = lineOf(b, +f); b.t[+f].x = v.slice(0, MAX); }, trim: b => { for (const l of b.t) l.x = l.x.trim(); if (b.t.length > 1) { b.t = b.t.filter(l => l.x); if (!b.t.length) b.t = [newLine(b)]; } }, partOf: f => "n" + f, fieldOf: id => id ? String(Math.max(0, idx(id))) : null, fieldName: f => +f ? "The second name" : "The name on the bumper",
    missing: b => b.t.some(l => l.x.trim()) ? null : { field: "0", label: "Name" }, aim, land, add, drop, trayItems: () => Emotes.groups.flatMap(([group, list]) => list.map(e => ({ e: e.ch, name: e.name, img: Emotes.icon(e, 88, "#1c7f8c"), group }))), tools, usePanel: b => { cur = b; return [bottlePanel(), { type: "note", text: "For a mug or cup, measure straight across the bottom and pick the closest size. Mug bumpers are 15 mm tall (12 mm on the small cups), so they sit under the handle. They're new: we'll tell you the price in our chat." }]; }, useName: b => { const x = baseOf(b.p); return `${x.brand} ${x.size}`; },
    nameFor: (b, id) => id === "base" ? "The bumper" : `"${(b.t[idx(id)] || { x: "" }).x.trim()}"`, priceOf, sku, money, describe: b => [`${baseOf(b.p).brand} ${baseOf(b.p).size}`, b.c, b.s === "e" ? "engraved" : `${styleName[b.s].toLowerCase()}, name in ${nameColour(b)}`, b.w === "knit" && "knitted wall"].filter(Boolean).join(", "), label: b => b.t.map(l => l.x.trim()).filter(Boolean).join(" / ") || "New bumper",
    words: { another: "+ Another bumper", added: "Another bumper, for the same bottle. Type the name", gone: "Bumper removed", add: n => `Add a ${n.toLowerCase()} picture`, full: "That name is full. Take a letter or two out first", type: "The name on the bumper" } };
})();
