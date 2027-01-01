// Made by shopify-theme/gen-v2.mjs from customiser-v2: edit the files there, not this one.
// ---- plaque.js ----
// Flat products with words on them, for the RT3D workspace (customiser v2, 2026-12-11): desk plates, magnets, ornaments and
// bag tags. Each one's own shapes, sizes and codes come from its live file (plates.js, magnets.js, ornaments.js, tags.js)
// untouched: the plate and its border are one part, and each line of words is a part that can be typed on.
// P says what's different about the product: see magnets/product.js for the shortest one.
"use strict";

const Plaque = P => {
  const F = DesignCode.FONTS, { ICON } = Shapes, copy = x => JSON.parse(JSON.stringify(x)), SIZE_NAMES = { S: "Small", M: "Medium", L: "Large" };
  let colours = []; const known = n => colours.some(c => c[0] === n), hex = n => (colours.find(c => c[0] === n) || colours[0])[1], pick = (...names) => names.find(known) || colours[0][0], rgb = n => Shapes.rgb(hex(n));
  const fontOf = k => `${(F[k] || F.poppins).weight}|${(F[k] || F.poppins).web}`, lines = t => P.lines(t), count = t => lines(t).length, isName = t => t.s === "name", words = (t, i) => (t.l[i] && i < count(t) ? t.l[i].x.trim() : "");
  const engine = t => ({ ...t, l: t.l.slice(0, count(t)).map(l => ({ x: l.x, font: fontOf(l.f) })) });

  // ---- where the words really are: listens in while the live code draws them, so nothing about its layout is repeated here ----
  const meter = document.createElement("canvas").getContext("2d");
  function listen(fn, cell) {
    const C = CanvasRenderingContext2D.prototype, fill = C.fillText, draw = Emotes.draw, heard = []; let quiet = false;
    const note = (g, o, x, y) => { const M = g.getTransform(), l = Math.hypot(M.a, M.b) || 1; heard.push({ ...o, on: g.canvas, x: (M.a * x + M.c * y + M.e) * cell, y: (M.b * x + M.d * y + M.f) * cell, ux: M.a / l, uy: M.b / l, k: l * cell }); };
    C.fillText = function (s, x, y, ...r) { if (!quiet) note(this, { text: s, font: this.font }, x, y); return fill.call(this, s, x, y, ...r); };
    Emotes.draw = function (g, e, x, y, size) { note(g, { icon: e, size }, x, y + size / 2); quiet = true; try { return draw.call(Emotes, g, e, x, y, size); } finally { quiet = false; } };
    try { const L = fn(); let big = null; for (const h of heard) if (!big || h.on.width >= big.width) big = h.on; return { L, heard: heard.filter(h => h.on === big) }; } finally { C.fillText = fill; Emotes.draw = draw; }
  }
  // each line: its middle, angle and capitals' height, and how far along each letter starts (mm, from its middle)
  function rows(heard, texts, L) {
    const out = []; let n = 0;
    for (const text of texts) {
      let left = Emotes.split(text).length; const marks = [], dir = [], caps = []; let end = 0, mid = null;
      while (left > 0 && n < heard.length) {
        const h = heard[n++], at = (x, y) => [x - L.w / 2, L.h / 2 - y]; if (!dir.length) dir.push(h.ux, -h.uy); const nx = -dir[1], ny = dir[0], along = ([x, y]) => x * dir[0] + y * dir[1];
        if (h.icon) { const p = at(h.x, h.y), pad = h.size * h.k * 0.06; marks.push(along(p) - pad); end = along(p) + h.size * h.k + pad; caps.push(h.size * h.k / 1.3); mid = mid ?? (p[0] * nx + p[1] * ny); left--; }
        else { meter.font = h.font; const p = at(h.x, h.y), cap = (meter.measureText("H").actualBoundingBoxAscent || 5) * h.k, list = Emotes.split(h.text); let s = ""; for (const c of list) { marks.push(along(p) + meter.measureText(s).width * h.k); s += c; } end = along(p) + meter.measureText(s).width * h.k; caps.push(cap); mid = p[0] * nx + p[1] * ny + cap / 2; left -= list.length; }
      }
      if (!marks.length) continue; const c = (marks[0] + end) / 2; out.push({ x: dir[0] * c - dir[1] * mid, y: dir[1] * c + dir[0] * mid, a: Math.atan2(dir[1], dir[0]) * 180 / Math.PI, cap: Math.max(...caps), marks: [...marks, end].map(m => m - c), wide: end - marks[0] });
    }
    return out;
  }

  // everything about a design's shape, made once: the pictures, the border alone, and the lines
  const CELL = P.cell || 0.14, shapeKey = t => JSON.stringify([t.s, t.z, t.r, t.a, t.b, t.l.slice(0, count(t)).map(l => [l.x.trim(), l.f])]);
  const geo = t => Shapes.keep("g" + shapeKey(t), () => {
    const full = engine(t), { L, heard } = listen(() => P.engine.layout(full, CELL), CELL), used = t.l.slice(0, count(t)).map((l, i) => i).filter(i => words(t, i)), stand = isName(t) && !used.length;
    const R = rows(heard, stand ? [P.placeholder || "Name"] : used.map(i => words(t, i)), L), row = {}; (stand ? [0] : used).forEach((i, k) => { row[i] = R[k]; });
    return { L, row, stand, edge: isName(t) ? null : P.engine.layout({ ...full, l: [] }, CELL).front };
  });
  // a line with nothing in it yet still needs somewhere to type
  function rowOf(t, i) {
    const G = geo(t); if (G.row[i]) return G.row[i]; const o = G.row[1 - i], face = P.face ? P.face(G.L) : { y: 0, h: G.L.h }; if (!o) return { x: 0, y: face.y, a: t.s === "surf" ? 90 : 0, cap: Math.min(G.L.w, face.h) * 0.18, marks: [0], wide: 0 };
    const s = (i ? -1 : 1) * o.cap * 1.15, r = o.a * Math.PI / 180; return { x: o.x - Math.sin(r) * s, y: o.y + Math.cos(r) * s, a: o.a, cap: o.cap * (i ? 0.6 : 1.4), marks: [0], wide: 0 };
  }
  const idx = id => id && id[0] === "l" ? +id[1] : -1, poseOf = (t, id) => { if (id === "base") return { x: 0, y: 0, a: 0, s: 1 }; const i = idx(id); if (i < 0 || i >= count(t)) return null; const r = rowOf(t, i); return { x: r.x, y: r.y, a: r.a, s: 1 }; };

  async function loadFonts(t) { await Promise.all(t.l.slice(0, count(t)).map(l => { const f = F[l.f] || F.poppins; return document.fonts.load(`${f.weight} 40px "${f.web}"`, l.x || "Name").catch(() => { }); })); }
  async function build(t) {
    await loadFonts(t);
    const G = geo(t), { L } = G, sk = shapeKey(t), B = P.depth.base, T = B + P.depth.raised, xy = c => (u, v) => [u - L.w / 2, v - (c.height * CELL - L.h) - L.h / 2], flat = (c, z0, z1) => Tags.flatMesh(c, CELL, xy(c), z0, z1), none = { x: 0, y: 0, a: 0 };
    const M = Shapes.keep("m" + sk, () => {
      const small = c => { const k = Math.max(L.w, L.h) / 220, W = Math.ceil(c.width * CELL / k), H = Math.ceil(c.height * CELL / k), s = document.createElement("canvas"); s.width = W; s.height = H; s.getContext("2d").drawImage(c, 0, 0, c.width * CELL / k, c.height * CELL / k); return [s, k]; }, [pic, k] = small(L.back);
      // the words on their own: the raised picture without the border, each dot going to the line it's nearest
      const ids = Object.keys(G.row).filter(i => G.row[i]), W = L.front.width, H = L.front.height, front = L.front.getContext("2d").getImageData(0, 0, W, H), edge = G.edge && G.edge.getContext("2d").getImageData(0, 0, W, H).data, text = {};
      for (const i of ids) { const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), img = g.createImageData(W, H), r = G.row[i], o = ids.map(j => G.row[j]).filter(q => q !== r)[0], a = r.a * Math.PI / 180, far = (q, x, y) => Math.abs(-(x - q.x) * Math.sin(a) + (y - q.y) * Math.cos(a)) / q.cap;
        for (let p = 0; p < W * H; p++) { let v = front.data[p * 4]; if (v && edge && edge[p * 4] > 100) v = 0; if (v && o) { const x = (p % W + 0.5) * CELL - L.w / 2, y = L.h / 2 - (Math.floor(p / W) + 0.5) * CELL; if (far(o, x, y) < far(r, x, y)) v = 0; } img.data[p * 4] = img.data[p * 4 + 1] = img.data[p * 4 + 2] = v; img.data[p * 4 + 3] = 255; } g.putImageData(img, 0, 0); text[i] = flat(c, B, T); }
      const box = i => { const r = G.row[i], a = r.a * Math.PI / 180, w = r.wide / 2 + r.cap * 0.22, h = r.cap * 0.78, C = L.w / 2, D = L.h / 2; return Shapes.mask(L.w, L.h, C, D, g => { g.save(); g.translate(C + r.x, D - r.y); g.rotate(-a); g.beginPath(); g.roundRect(-w, -h, w * 2, h * 2, r.cap * 0.25); g.fill(); g.restore(); }, 1); };
      return { back: flat(L.back, 0, B), edge: G.edge && flat(G.edge, B, T), more: P.more ? P.more(engine(t), L, CELL) : [], mask: Shapes.ofPic(pic, k, L.w / 2, L.h / 2, 2), text, boxes: Object.fromEntries(ids.map(i => [i, box(i)])) };
    });
    const wide = Math.round(M.mask.box[2] - M.mask.box[0]), base = { id: "base", kind: "base", fixed: true, key: sk, mm: P.sizeMm[t.z], top: 0, face: T, mask: M.mask, bake: none, pose: { ...none, s: 1 }, rules: [{ axis: "x", text: wide >= 100 ? `${(wide / 10).toFixed(1).replace(".0", "")} cm` : `${wide} mm` }],
      list: [{ name: "back", mesh: M.back, color: rgb(t.c) }, { name: "edge", mesh: M.edge, color: rgb(t.k) }, ...M.more.map(([name, mesh, c]) => ({ name, mesh, color: c ? Shapes.rgb(c) : rgb(t.c) }))].filter(m => m.mesh).map(m => ({ ...m, key: Shapes.idOf(m.mesh) })) };
    const parts = [base]; for (const i of Object.keys(M.text)) { const r = G.row[i], pose = { x: r.x, y: r.y, a: r.a, s: 1 }; if (M.text[i]) parts.push({ id: "l" + i, kind: "line", text: i, shy: true, mm: r.cap, key: [words(t, +i), t.l[i] && t.l[i].f].join("|"), top: B, face: T, mask: M.boxes[i], bake: { x: r.x, y: r.y, a: r.a }, pose, keep: G.stand, ...(isName(t) ? { grips: { size: "steps" }, rules: base.rules.map(q => ({ ...q, box: shift(M.mask.box, r) })) } : {}), list: [{ name: "k", key: Shapes.idOf(M.text[i]), mesh: M.text[i], color: rgb(t.k), alpha: G.stand ? 0.35 : 1 }] }); }
    const b = M.mask.box; return { parts, w: b[2] - b[0] + 8, h: b[3] - b[1], low: b[1], high: b[3], unit: Math.max(b[3] - b[1], (b[2] - b[0]) * 0.6), face: T, still: true, ground: { wallZ: 0 }, reach: Math.max(b[2] - b[0], b[3] - b[1]), ...(P.setting ? P.setting(t, L) : {}) };
  }
  const shift = (b, r) => [b[0] - r.x, b[1] - r.y, b[2] - r.x, b[3] - r.y];

  // ---- typing ----
  function line(t, f) {
    const r = rowOf(t, +f), x = t.l[+f].x, lead = x.length - x.trimStart().length, chars = Emotes.split(x.trim()), at = []; let u = 0; chars.forEach((c, i) => { for (let k = 0; k < c.length; k++) at[u++] = r.marks[i] ?? 0; }); at[u] = r.marks[chars.length] ?? r.marks[r.marks.length - 1]; const sp = r.cap * 0.38;
    return { length: x.length, at: i => { const j = i - lead; return j < 0 ? at[0] + j * sp : j > u ? at[u] + (j - u) * sp : at[j]; }, y: 0, up: r.cap * 0.82, down: r.cap * 0.74, z: P.depth.base + P.depth.raised };
  }
  const max = i => P.maxChars[i];

  // ---- pictures from the tray go into the words, and the two lines can change places ----
  function aim(t, what, x, y) {
    const near = [...Array(count(t)).keys()].filter(i => words(t, i)).map(i => { const r = rowOf(t, i), a = r.a * Math.PI / 180, dx = x - r.x, dy = y - r.y; return { i, r, along: dx * Math.cos(a) + dy * Math.sin(a), off: Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)) }; }).sort((a, b) => a.off - b.off)[0];
    if (what.id) { const i = idx(what.id), j = 1 - i; return near && near.i === j && words(t, i).length <= max(j) && words(t, j).length <= max(i) && near.off < near.r.cap ? { part: "l" + j, swap: true, words: "Swap the two lines" } : null; }
    if (!near) return { part: "base", f: 0, at: 0, words: "Drop it here" };
    const L = line(t, near.i); let best = 0, d = 1e9; for (let i = 0, u = 0, c = Emotes.split(t.l[near.i].x); i <= c.length; u += (c[i] || "").length, i++) { const inside = i && i < c.length && c[i] !== " " && c[i - 1] !== " ", k = Math.abs(L.at(u) - near.along) + (inside ? near.r.cap * 1.2 : 0); if (k < d) { d = k; best = u; } }
    const r = near.r, a = r.a * Math.PI / 180, p = v => [r.x + L.at(best) * Math.cos(a) - v * Math.sin(a), r.y + L.at(best) * Math.sin(a) + v * Math.cos(a)]; return { f: near.i, at: best, line: [p(-L.down), p(L.up)], words: "Drop it into the words" };
  }
  const put = (t, f, at, e) => { const l = t.l[f]; if (l.x.length + e.length > max(f)) return null; l.x = l.x.slice(0, at) + e + l.x.slice(at); return "l" + f; };
  function land(t, what, a) { if (a.swap) { [t.l[0], t.l[1]] = [t.l[1], t.l[0]]; return { rename: { l0: "l1", l1: "l0" } }; } const id = put(t, a.f, a.at, what.e); return id && { id }; }
  function add(t, e, on) { const i = Math.max(0, idx(on)), x = t.l[i].x.trimEnd(); t.l[i].x = x; return put(t, i, x.length, x && !Emotes.find(Emotes.split(x).pop()) && x.length + e.length < max(i) ? " " + e : e); }
  const drop = (t, id) => { const i = idx(id); if (i >= 0) t.l[i].x = ""; };
  const nudgeBy = (t, id, dx, dy) => { const i = idx(id), j = 1 - i; return dy && (dy < 0) === (i === 0) && count(t) > 1 && words(t, 0) && words(t, 1) && words(t, i).length <= max(j) && words(t, j).length <= max(i) ? land(t, { id }, { swap: true }) : null; };

  // ---- toolbars ----
  const shapePic = s => Shapes.keep("pic" + s, () => {
    const L = P.engine.layout({ ...engine({ ...blank(), s, z: "M" }), l: s === "name" ? [{ x: "Ava", font: "800|Poppins" }] : [] }, 0.5), c = document.createElement("canvas"), k = 88 / Math.max(L.w, L.h), W = L.back.width, H = L.back.height; c.width = c.height = 96; const g = c.getContext("2d");
    for (const [p, col] of [[L.back, "#d9a441"], [L.front, "#fffaf0"]]) { const q = document.createElement("canvas"); q.width = W; q.height = H; const h = q.getContext("2d"), d = p.getContext("2d").getImageData(0, 0, W, H), v = Shapes.rgb(col); for (let i = 0; i < d.data.length; i += 4) { d.data[i + 3] = d.data[i]; d.data[i] = v[0] * 255; d.data[i + 1] = v[1] * 255; d.data[i + 2] = v[2] * 255; } h.putImageData(d, 0, 0); g.drawImage(q, 48 - L.w * k / 2, 48 - L.h * k / 2, W * 0.5 * k, H * 0.5 * k); }
    return c.toDataURL();
  });
  const shapePanel = () => ({ type: "grid", named: true, label: "Shape", items: Object.entries(P.shapes).map(([v, title]) => ({ v, title, img: shapePic(v) })), get: t => cur.s, set: (t, v) => { t.s = v; }, geo: true }); let cur = null;
  const price = (z, t) => Shapes.price(P.sku(z, t || {}), P.prices[z]), setPrice = z => Shapes.price(`${P.sku(z, {})}-${P.set.of}`, P.set.prices[z]);
  const sizePanel = t => ({ type: "choice", label: "Size", items: ["S", "M", "L"].map(v => ({ v, text: SIZE_NAMES[v], small: `${P.sizeWords(v, t)} · ${Shapes.money(price(v, t))}` })), get: () => t.z, set: (t, v) => { t.z = v; }, geo: true });
  const colour = (label, k) => ({ type: "colours", label, get: () => cur[k], set: (t, v) => { t[k] = v; } });
  function tools(t, id) {
    cur = t; const own = P.tools ? P.tools(t, id) : [], size = { id: "size", label: "Size", icon: ICON.size, panel: [sizePanel(t)] }, back = { id: "back", label: P.backName || "Colour", dot: hex(t.c), panel: [colour(P.backName || "Colour", "c")] };
    if (id === "base") return [{ id: "shape", label: "Shape", icon: ICON.shape, panel: [shapePanel()] }, { ...back, id: "colour", label: "Colour" }, !isName(t) && { id: "edge", label: P.canBorder ? "Border" : "Raised", dot: hex(t.k), panel: [...(P.canBorder ? [{ type: "choice", label: "A raised border", items: [{ v: 1, text: "With a border" }, { v: 0, text: "No border" }], get: () => t.r ? 1 : 0, set: (t, v) => { t.r = v; }, geo: true }] : []), colour("Border and words", "k")] }, size, ...own].filter(Boolean);
    const i = idx(id), l = t.l[i]; if (!l) return []; const other = count(t) > 1 && !words(t, 1 - i);
    return [{ id: "edit", label: "Type", icon: ICON.edit, act: "edit", field: String(i) }, { id: "font", label: "Font", icon: ICON.font, panel: [{ type: "fonts", groups: Shapes.groups(Object.keys(F)), sample: l.x.trim() || "Name", get: () => cur.l[i].f, set: (t, v) => { t.l[i].f = v; }, geo: true }] }, { id: "colour", label: "Colour", dot: hex(t.k), panel: [colour(isName(t) ? "Letters" : P.canBorder || t.s !== "name" ? "Words and border" : "Words", "k")] },
      isName(t) && back, isName(t) && size, other && { id: "second", label: "Add a line", icon: ICON.lines, act: "edit", field: String(1 - i) }, count(t) > 1 && !other && words(t, i).length <= max(1 - i) && words(t, 1 - i).length <= max(i) && { id: "swap", label: "Swap lines", icon: ICON.swap, act: "run", run: t => { [t.l[0], t.l[1]] = [t.l[1], t.l[0]]; } }, ...own, { id: "delete", label: "Remove", act: "delete" }].filter(Boolean);
  }

  const blank = () => ({ ...P.blank(pick), l: P.fonts.map(f => ({ x: "", f })) }), make = (o, texts) => { const t = { ...blank(), ...o }; texts.forEach(([x, f], i) => { t.l[i] = { x, f }; }); return t; };
  const tidy = it => { const t = P.clean(it, F); while (t.l.length < 2) t.l.push({ x: "", f: P.fonts[1] }); t.c = (({ Lavender: "Violet", "Pastel Rose": "Peach", Bubblegum: "Pink" })[t.c] || t.c); t.k = (({ Lavender: "Violet", "Pastel Rose": "Peach", Bubblegum: "Pink" })[t.k] || t.k); if (!known(t.c)) t.c = blank().c; if (!known(t.k)) t.k = blank().k; return t; };
  const say = t => [0, 1].slice(0, count(t)).map(i => words(t, i)).filter(Boolean).join(" / ");
  // a set (four magnets, three ornaments) costs less than one by one, the same rule as the cart
  const sets = list => { let sum = 0, saved = []; for (const z of ["S", "M", "L"]) { const n = list.filter(t => t.z === z).length, s = P.set ? Math.floor(n / P.set.of) : 0; sum += s * (P.set ? setPrice(z) : 0) + (n - s * (P.set ? P.set.of : 0)) * price(z); if (s) saved.push(`${s * P.set.of} ${SIZE_NAMES[z].toLowerCase()} ${P.many} at the set price, ${Shapes.money(s * setPrice(z))}`); } return { sum, saved }; };
  return {
    base: "base", storeKey: P.storeKey, view: P.view || { yaw: 0.3, pitch: 0.1 }, spin: 1.3, sizes: ["S", "M", "L"], sizeMm: P.sizeMm, maxItems: P.maxItems || 20, inserts: true, textMax: f => max(+f),
    init: async () => { colours = (await Shapes.readData()).colours; await Shapes.loadFonts(Object.keys(F)); }, colours: () => colours, blank, starter: () => make(...P.starter(pick)), tidy, another: t => { const n = copy(t); n.l.forEach(l => { l.x = ""; }); return n; },
    // a code leaves out empty lines, so a line hidden by a one-line shape must not slide up into an empty first one
    encode: (n, list) => P.encode(n, list.map(t => isName(t) && !words(t, 0) ? { ...t, l: t.l.map(l => ({ ...l, x: "" })) } : t)), decode: async text => { const d = await P.decode(text); return { n: d.n, items: d.items.slice(0, P.maxItems || 20).map(tidy) }; },
    build, poseOf, has: (t, id) => id === "base" || (idx(id) >= 0 && !!words(t, idx(id))), line, text: (t, f) => t.l[+f].x, setText: (t, f, v) => { t.l[+f].x = v.slice(0, max(+f)); }, trim: t => { for (const l of t.l) l.x = l.x.trim(); }, partOf: f => "l" + f, fieldOf: id => id === "base" ? "0" : id ? String(idx(id)) : null, fieldName: f => +f ? "The second line" : "The first line",
    missing: t => !words(t, 0) ? { field: "0", label: "Name" } : count(t) > 1 && !words(t, 1) ? { field: "1", label: "2nd line" } : null,
    aim, land, add, drop, nudgeBy, trayItems: () => Emotes.groups.flatMap(([group, list]) => list.map(e => ({ e: e.ch, name: e.name, img: Emotes.icon(e, 88, P.trayColour || "#1c68c4"), group }))), tools, usePanel: t => { cur = t; return [shapePanel(), sizePanel(t)]; }, useName: t => P.shapes[t.s],
    sizeWords: (t) => `${SIZE_NAMES[t.z]}, ${P.sizeWords(t.z, t)}`, nameFor: (t, id) => id === "base" ? `The ${P.one}` : `"${words(t, idx(id))}"`, priceOf: t => price(t.z, t), sku: t => P.sku(t.z, t), set: P.set && P.set.of, money: Shapes.money, total: list => sets(list).sum, extraLine: list => sets(list).saved.join(". "),
    describe: t => [P.shapes[t.s], say(t) && `"${say(t)}"`, `${t.c} with ${t.k}`, `${SIZE_NAMES[t.z].toLowerCase()}, ${P.sizeWords(t.z, t)}`, P.say && P.say(t)].filter(Boolean).join(", "), label: t => say(t) || `New ${P.one}`, check: async t => { await loadFonts(t); return geo(t).L.warn; },
    words: { another: `+ Another ${P.one}`, added: `Another ${P.one}, in the same style. Type the words`, gone: `${P.one[0].toUpperCase() + P.one.slice(1)} removed`, add: n => `Add a ${n.toLowerCase()} picture`, shy: "The words keep themselves in the middle", full: "That line is full. Take a letter or two out first", ...P.words },
  };
};

// ---- product.js ----
// Bag tags for the RT3D workspace (customiser v2, 2026-12-11). Shapes, sizes, holes and the strap come from Tag Studio's
// tags.js, RTT1- codes from code.js. prices: a copy of the shop's on 2026-12-11, in cents, for this preview only
"use strict";

const Product = Plaque({
  storeKey: "rt3d-v2-tags", one: "tag", many: "tags", engine: Tags, depth: { base: Tags.T_BACK, raised: Tags.T_FRONT }, shapes: Tags.LABELS.shapes, sizeMm: { S: 70, M: 100, L: 130 }, maxChars: [30, 30], maxItems: 10, cell: 0.14, placeholder: "NAME",
  lines: t => t.s === "name" ? [0] : [0, 1], fonts: ["block", "block"], sku: (z, t) => `RTT-${z}-${t.a === "loop" ? "LOOP" : "STD"}`, prices: { S: 850, M: 1100, L: 1350 }, backName: "Backing", trayColour: "#1c68c4",
  blank: pick => ({ s: "name", z: "M", a: "key", c: pick("Blue"), k: pick("Lumi White", "White"), b: 0 }), starter: () => [{ s: "luggage", a: "slot" }, [["THEO", "block"], ["Room 4 ⚽", "poppins"]]],
  sizeWords: (z, t) => `about ${Tags.SIZES[z][["name", "luggage", "rect"].includes(t.s) ? "len" : "d"]} mm`, say: t => Tags.LABELS.attach[t.a].toLowerCase().replace("tpu", "TPU"),
  clean: it => ({ s: Tags.LABELS.shapes[it.s] ? it.s : "name", z: Tags.SIZES[it.z] ? it.z : "M", a: Tags.LABELS.attach[it.a] ? it.a : "key", c: String(it.c || ""), k: String(it.k || ""), b: it.b === 1 || it.b === 2 ? it.b : 0, l: (Array.isArray(it.l) ? it.l : []).slice(0, 2).map(l => ({ x: String(l.x || "").slice(0, 30), f: DesignCode.FONTS[l.f] ? l.f : "block" })) }),
  encode: (n, t) => DesignCode.encodeTags({ n, t }), decode: async s => { const d = await DesignCode.decodeTags(s); return { n: d.n, items: d.t }; },
  more: o => o.a === "loop" ? [["stud", Tags.parts(o, 0.3).stud]] : [],
  tools: (t, id) => [
    { id: "hole", label: "Hole", icon: Shapes.ICON.clip, panel: [{ type: "choice", label: "How it attaches", items: [["key", "Keyring hole", "5 mm, for a split ring"], ["clip", "Clip hole", "8 mm, for a carabiner or clip"], ["tie", "Cable-tie hole", "4 mm"], ["slot", "Strap slot", "A strap or luggage loop threads through"], ["loop", "Built-in TPU loop", "A bendy strap that does up on itself"]].map(([v, text, small]) => ({ v, text, small })), get: () => t.a, set: (t, v) => { t.a = v; }, geo: true }] },
    id !== "base" && t.s !== "name" && { id: "big", label: "Text size", icon: Shapes.ICON.size, panel: [{ type: "choice", label: "How big the words are", items: [[0, "Standard"], [1, "Bigger"], [2, "As big as fits"]].map(([v, text]) => ({ v, text })), get: () => t.b || 0, set: (t, v) => { t.b = v; }, geo: true }] }].filter(Boolean).filter(b => id === "base" || b.id === "big" || t.s === "name"),
});
