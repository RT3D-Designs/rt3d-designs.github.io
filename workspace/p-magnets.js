// Made by shopify-theme/gen-v2.mjs from customiser-v2: edit the files there, not this one.
// ---- magnets.js ----
// RT3D name magnets (2026-11-21): a flat fridge or locker magnet with a raised name, in two colours, with pockets in the
// back for round magnets. Picked from the research on what personalised prints sell (reports\Popular personalised 3D print
// products.md, idea 7: name magnets and locker tags, bought in sets). Built on the ornaments' engine (ornaments\ornaments.js):
// drawn as pictures in mm and turned into flat parts by the bag tags' outline maker (Tag Studio\web\tags.js).
// Printed face up, no supports, three parts:
//  - the back layer (0 to POCKET mm, the magnet's colour) with round holes where the magnets go (glued in after printing)
//  - the rest of the magnet (POCKET to BASE mm, the same colour), which bridges over the holes
//  - everything raised on its face (RAISED mm, the second colour): the words and a border. One colour change.
// Also holds the design codes (RTM1-), packed like the other designers' codes. Magnet Studio (Documents\Magnet Studio)
// loads this same file, so the customer's preview, the code and the print file always agree.
"use strict";

const Magnets = (() => {
  // SIZES: how tall the magnet is (mm). A name-only magnet has letters about a third of that tall; a locker tag is that
  // tall and half as long again.
  const SIZES = { S: 50, M: 65, L: 80 };
  const BASE = 3.6, RAISED = 1.2;                 // thicknesses (mm)
  // the magnets: round, MAG_D across and MAG_T thick (10 x 2 mm neodymium discs), in holes a little bigger, POCKET deep
  const MAG_D = 10, MAG_T = 2, FIT = 0.3, POCKET = MAG_T + 0.3, WALL = 1.6;
  const HOLE_R = (MAG_D + FIT) / 2;
  const RIM_IN = 1.6, RIM_W = 1.4, CLEAR = 1.2;   // the border: how far in from the edge, how wide, and the gap inside it
  const PAD = 1.5;                                // empty space round the picture
  const SHAPES = { name: "Name only", tag: "Locker tag", circle: "Circle", heart: "Heart", star: "Star", cloud: "Cloud" };
  const SHAPE_HINTS = {
    name: "Just the name, cut out round its letters. Bold, chunky fonts look best.",
    tag: "A tag with rounded corners: for lockers, the fridge or a filing cabinet.",
    circle: "A round magnet.", heart: "A heart.", star: "A five-point star.", cloud: "A fluffy cloud.",
  };
  const MAX_CHARS = [16, 24];                     // the name, the second line
  const DEFAULTS = { s: "name", z: "M", c: "White", k: "Blue", r: 1 };

  // ---- pictures ----
  const canvasMm = (wmm, hmm, cell) => Tags.canvasMm(wmm, hmm, cell);
  const maskOf = c => { const d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data, m = new Uint8Array(c.width * c.height); for (let i = 0; i < m.length; i++) m[i] = d[i * 4] > 127 ? 1 : 0; return m; };
  function toCanvas(m, cols, rows) {
    const c = document.createElement("canvas"); c.width = cols; c.height = rows;
    const g = c.getContext("2d"), img = g.createImageData(cols, rows);
    for (let i = 0; i < m.length; i++) { const v = m[i] ? 255 : 0; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0); return c;
  }
  // Exact distances (Felzenszwalb), as in ornaments.js: for every pixel, how far (in pixels) to the nearest pixel where m is `to`
  function distances(m, cols, rows, to) {
    const INF = 1e20, n = Math.max(cols, rows), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    const grid = new Float64Array(cols * rows); for (let i = 0; i < grid.length; i++) grid[i] = m[i] === to ? 0 : INF;
    const pass = len => {
      let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
      for (let q = 1; q < len; q++) {
        let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
        while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
        k++; v[k] = q; z[k] = s; z[k + 1] = INF;
      }
      k = 0;
      for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[v[k]]; }
    };
    for (let x = 0; x < cols; x++) { for (let y = 0; y < rows; y++) f[y] = grid[y * cols + x]; pass(rows); for (let y = 0; y < rows; y++) grid[y * cols + x] = d[y]; }
    for (let y = 0; y < rows; y++) { for (let x = 0; x < cols; x++) f[x] = grid[y * cols + x]; pass(cols); for (let x = 0; x < cols; x++) grid[y * cols + x] = Math.sqrt(d[x]); }
    return grid;
  }
  const shrunk = (m, cols, rows, r) => { const D = distances(m, cols, rows, 0), o = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) o[i] = m[i] && D[i] > r ? 1 : 0; return o; };
  const grown = (m, cols, rows, r) => { const D = distances(m, cols, rows, 1), o = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) o[i] = m[i] || D[i] <= r ? 1 : 0; return o; };

  // ---- text (as ornaments.js: lines sized by their capitals, runs of letters drawn whole, icons from Emotes) ----
  const capShares = new Map();
  function capShare(font) {
    if (capShares.has(font)) return capShares.get(font);
    const [weight, family] = String(font).includes("|") ? String(font).split("|") : ["", font];
    const g = document.createElement("canvas").getContext("2d"); g.font = `${weight ? weight + " " : ""}100px "${family}"`;
    const s = (g.measureText("H").actualBoundingBoxAscent || 72) / 100;
    if (document.fonts && document.fonts.check && document.fonts.check(g.font, "H")) capShares.set(font, s);
    return s;
  }
  function drawLine(g, text, font, cap, cx, cy, measureOnly) {
    const [weight, family] = String(font).includes("|") ? String(font).split("|") : ["", font];
    const em = cap / capShare(font);
    g.font = `${weight ? weight + " " : ""}${em}px "${family}"`; g.textBaseline = "alphabetic";
    const E = typeof Emotes !== "undefined" ? Emotes : null, emo = cap * 1.3, pad = cap * 0.1;
    const runs = [];
    for (const ch of E ? E.split(text) : [...text]) {
      const e = E ? E.find(ch) : null;
      if (e) runs.push({ e }); else if (runs.length && runs[runs.length - 1].t !== undefined) runs[runs.length - 1].t += ch; else runs.push({ t: ch });
    }
    for (const r of runs) r.w = r.e ? emo + pad * 2 : g.measureText(r.t).width;
    const total = runs.reduce((s, r) => s + r.w, 0);
    if (measureOnly) return total;
    let x = cx - total / 2;
    for (const r of runs) { if (r.e) E.draw(g, r.e, x + pad, cy - emo / 2, emo); else g.fillText(r.t, x, cy + cap / 2); x += r.w; }
    return total;
  }
  const SECOND = 0.6, SPACE = 0.34;
  function drawBlock(g, lines, cap, cx, cy) {
    const caps = lines.map((_, i) => i ? cap * SECOND : cap), total = caps.reduce((s, c) => s + c, 0) + (lines.length > 1 ? cap * SPACE : 0);
    let y = cy - total / 2;
    lines.forEach((l, i) => { drawLine(g, l.x, l.font, caps[i], cx, y + caps[i] / 2); y += caps[i] + cap * SPACE; });
  }

  // ---- shapes: each drawn in its own w x h box (mm, y down). mags: where the magnets go; centre: the words' middle ----
  const rounded = (g, path, r) => { g.fill(path); g.save(); g.lineJoin = "round"; g.lineWidth = r * 2; g.strokeStyle = "#fff"; g.stroke(path); g.restore(); };
  function shapeOf(s, S) {
    if (s === "tag") { const w = S * 1.5, h = S, p = new Path2D(); p.roundRect(0, 0, w, h, h * 0.18); return { w, h, body: g => g.fill(p), mags: [[w * 0.3, h / 2], [w * 0.7, h / 2]] }; }
    if (s === "circle") { const p = new Path2D(); p.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); return { w: S, h: S, body: g => g.fill(p), mags: [[S / 2, S / 2]] }; }
    if (s === "heart") {
      const w = S * 1.04, h = S, p = new Path2D();
      p.addPath(new Path2D("M12 21.2C7.4 17.6 2.5 13.6 2.5 8.9 2.5 5.9 4.8 3.6 7.6 3.6c1.8 0 3.4.9 4.4 2.4 1-1.5 2.6-2.4 4.4-2.4 2.8 0 5.1 2.3 5.1 5.3 0 4.7-4.9 8.7-9.5 12.3z"), new DOMMatrix().scale(w / 19, h / 17.6).translate(-2.5, -3.6));
      return { w, h, body: g => g.fill(p), mags: [[w / 2, h * 0.42]], centre: [w / 2, h * 0.42] };
    }
    if (s === "star") {
      const r0 = S / 1.85, rr = 1.6, ro = r0 - rr, ri = ro * 0.5, w = 2 * r0 * Math.sin(Math.PI * 2 / 5), h = r0 * (1 + Math.cos(Math.PI / 5)), cx = w / 2, cy = r0;
      const p = new Path2D();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? ri : ro; const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a); i ? p.lineTo(x, y) : p.moveTo(x, y); }
      p.closePath();
      return { w, h, body: g => rounded(g, p, rr), mags: [[cx, cy + ri * 0.1]], centre: [cx, cy + ri * 0.12] };
    }
    if (s === "cloud") {
      const w = S * 1.5, h = S * 0.9, p = new Path2D();
      for (const [x, y, r] of [[0.22, 0.64, 0.34], [0.44, 0.42, 0.4], [0.68, 0.46, 0.34], [0.82, 0.68, 0.3]]) { p.moveTo(w * x + h * r, h * y); p.arc(w * x, h * y, h * r, 0, Math.PI * 2); }
      p.roundRect(w * 0.18, h * 0.5, w * 0.64, h * 0.48, h * 0.2);
      return { w, h, body: g => g.fill(p, "nonzero"), mags: [[w * 0.33, h * 0.62], [w * 0.67, h * 0.62]], centre: [w * 0.5, h * 0.64] };
    }
    return null;
  }

  // ---- layout ----
  // o: { s, z, r (1 = border), l: [{ x, font }] (font = engine font string, e.g. "800|Poppins") }
  // returns { back, front, holes (canvases, white on black), cell, w, h (mm), warn, cap (the name's capitals, mm), magnets }
  function layout(o, cell = 0.1) {
    const S = SIZES[o.z] || SIZES.M, warn = [];
    const lines = (o.l || []).filter(l => l && String(l.x || "").trim()).map(l => ({ x: String(l.x).trim(), font: l.font })).slice(0, o.s === "name" ? 1 : 2);
    if (o.s === "name" || !shapeOf(o.s, S)) return nameLayout(o, S, lines[0] || { x: "Name", font: "800|Poppins" }, cell, warn);
    const sh = shapeOf(o.s, S);
    const W = sh.w + 2 * PAD, H = sh.h + 2 * PAD, ox = PAD, oy = PAD;
    const pic = draw => { const p = canvasMm(W, H, cell); p.g.save(); p.g.translate(ox, oy); draw(p.g); p.g.restore(); return p; };
    const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell), px = mm => mm / cell;
    const back = maskOf(pic(sh.body).c);
    // the raised face: a border inside the edge, and the words
    const front = new Uint8Array(back.length);
    if (o.r) { const A = shrunk(back, cols, rows, px(RIM_IN)), B = shrunk(back, cols, rows, px(RIM_IN + RIM_W)); for (let i = 0; i < front.length; i++) if (A[i] && !B[i]) front[i] = 1; }
    let cap = 0;
    if (lines.length) {
      const coarse = Math.max(cell, 0.3), cc = Math.ceil(W / coarse), cr = Math.ceil(H / coarse);
      const roomPic = canvasMm(W, H, coarse); roomPic.g.save(); roomPic.g.translate(ox, oy); sh.body(roomPic.g); roomPic.g.restore();
      const inset = o.r ? RIM_IN + RIM_W + CLEAR : RIM_IN + 0.4;
      const room = shrunk(maskOf(roomPic.c), cc, cr, inset / coarse);
      const [cx, cy] = sh.centre ? [ox + sh.centre[0], oy + sh.centre[1]] : [ox + sh.w / 2, oy + sh.h / 2];
      const fits = c => {
        const t = canvasMm(W, H, coarse); drawBlock(t.g, lines, c, cx, cy);
        const a = t.g.getImageData(0, 0, t.c.width, t.c.height).data;
        for (let i = 0; i < room.length; i++) if (a[i * 4] > 90 && !room[i]) return false;
        return true;
      };
      const most = S * (o.s === "tag" ? 0.4 : 0.3);
      let lo = 1.5, hi = most;
      if (!fits(lo)) { cap = lo; warn.push(`"${lines.map(l => l.x).join(" / ")}" is too long for this magnet: try shorter words, a narrower font or a bigger size.`); }
      else if (fits(hi)) cap = hi;
      else { for (let n = 0; n < 10; n++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; } cap = lo; }
      if (cap < 5 && cap > 1.5) warn.push(`The words come out only ${cap.toFixed(1)} mm tall: a shorter line or a bigger size will print crisper.`);
      const t = canvasMm(W, H, cell); drawBlock(t.g, lines, cap, cx, cy);
      const m = maskOf(t.c); for (let i = 0; i < front.length; i++) if (m[i] && back[i]) front[i] = 1;
    }
    const holes = pockets(back, cols, rows, cell, sh.mags.map(([x, y]) => [ox + x, oy + y]), warn);
    return { back: toCanvas(back, cols, rows), front: toCanvas(front, cols, rows), holes: toCanvas(holes.mask, cols, rows), cell, w: W, h: H, warn, cap, magnets: holes.n };
  }
  // The spine through the middle of a name-shaped backing (so a space or an icon never leaves a loose piece) is kept
  // inside the backing's own reach: on each row between its leftmost and rightmost dot, and on each column between its
  // top and bottom dot. The name's measured width can start before a script capital's first stroke, or run past a
  // capital's last, and the spine's square end then stuck out of the outline as a spike (the user's FREYA, 2026-11-21).
  function addSpine(back, spine, cols, rows) {
    const r0 = new Int32Array(rows).fill(cols), r1 = new Int32Array(rows).fill(-1), c0 = new Int32Array(cols).fill(rows), c1 = new Int32Array(cols).fill(-1);
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (back[y * cols + x]) { if (x < r0[y]) r0[y] = x; r1[y] = x; if (y < c0[x]) c0[x] = y; c1[x] = y; }
    for (let y = 0; y < rows; y++) for (let x = r0[y]; x <= r1[y]; x++) if (spine[y * cols + x] && y >= c0[x] && y <= c1[x]) back[y * cols + x] = 1;
  }
  // A name-shaped magnet: the name, its outline grown out into a backing, a hidden spine through the middle (so it's one
  // piece), and round pads behind it where the magnets go
  function nameLayout(o, S, line, cell, warn) {
    const margin = 2.2 + S * 0.012, longest = S * 2.2;
    let cap = S * 0.34;
    const g0 = document.createElement("canvas").getContext("2d"), wide = drawLine(g0, line.x, line.font, cap, 0, 0, true);
    if (wide > longest) cap *= longest / wide;
    if (cap < 10) warn.push(`"${line.x}" is long for this size: its letters come out ${cap.toFixed(1)} mm tall. Try a bigger size.`);
    const tw = Math.min(wide * cap / (S * 0.34), longest);
    const W = tw + 2 * (margin + PAD) + cap * 0.6, H = Math.max(cap * 2.1, MAG_D + 2 * WALL + 2) + 2 * (margin + PAD), cx = W / 2, cy = H / 2 - cap * 0.05;
    const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
    const t = canvasMm(W, H, cell); drawLine(t.g, line.x, line.font, cap, cx, cy);
    const front = maskOf(t.c), back = grown(front, cols, rows, margin / cell);
    // the spine (behind the letters) and the magnets' pads, evenly along it
    const n = Math.max(1, Math.min(4, Math.round(tw / 48)));
    const at = Array.from({ length: n }, (_, i) => [cx - tw / 2 + tw * (i + 0.5) / n, cy]);
    const spine = canvasMm(W, H, cell); spine.g.fillRect(cx - tw / 2, cy - cap * 0.2, tw, cap * 0.4);
    addSpine(back, maskOf(spine.c), cols, rows);
    const extra = canvasMm(W, H, cell);
    for (const [x, y] of at) { extra.g.beginPath(); extra.g.arc(x, y, HOLE_R + WALL, 0, Math.PI * 2); extra.g.fill(); }
    const ex = maskOf(extra.c); for (let i = 0; i < back.length; i++) if (ex[i]) back[i] = 1;
    const holes = pockets(back, cols, rows, cell, at, warn);
    return { back: toCanvas(back, cols, rows), front: toCanvas(front, cols, rows), holes: toCanvas(holes.mask, cols, rows), cell, w: W, h: H, warn, cap, magnets: holes.n };
  }
  // the magnets' holes, at the spots given (moved a little inwards if they'd come too near an edge)
  function pockets(back, cols, rows, cell, spots, warn) {
    const D = distances(back, cols, rows, 0), need = (HOLE_R + WALL) / cell, mask = new Uint8Array(back.length);
    let n = 0, tight = false;
    for (const [x, y] of spots) {
      let best = null, bd = -1;
      const x0 = Math.round(x / cell), y0 = Math.round(y / cell), reach = Math.round(6 / cell), step = Math.max(1, Math.round(0.5 / cell));
      for (let dy = -reach; dy <= reach; dy += step) for (let dx = -reach; dx <= reach; dx += step) {
        const xx = x0 + dx, yy = y0 + dy; if (xx < 0 || yy < 0 || xx >= cols || yy >= rows) continue;
        const d = D[yy * cols + xx]; if (d >= need) { const score = -(dx * dx + dy * dy); if (!best || score > bd) { best = [xx, yy]; bd = score; } }
      }
      if (!best) { best = [x0, y0]; tight = true; }
      const r = HOLE_R / cell;
      for (let yy = Math.floor(best[1] - r); yy <= best[1] + r; yy++) for (let xx = Math.floor(best[0] - r); xx <= best[0] + r; xx++)
        if (xx >= 0 && yy >= 0 && xx < cols && yy < rows && (xx - best[0]) ** 2 + (yy - best[1]) ** 2 <= r * r) mask[yy * cols + xx] = 1;
      n++;
    }
    if (tight) warn.push("A magnet sits close to the edge here: a bigger size or a bolder font gives it more room.");
    return { mask, n };
  }

  // ---- parts ----
  // the three parts as closed meshes, centred on (0, 0), lying on the bed face up: the back layer with the magnets' holes
  // (0 to POCKET), the rest of the magnet (POCKET to BASE) and the raised face (BASE to BASE + RAISED)
  function parts(o, cell = 0.1) {
    const L = layout(o, cell);
    const toXY = c => (u, v) => [u - L.w / 2, v - (c.height * cell - L.h) - L.h / 2];
    const holed = L.back.getContext("2d"), hm = L.holes.getContext("2d").getImageData(0, 0, L.holes.width, L.holes.height).data;
    const lowPic = document.createElement("canvas"); lowPic.width = L.back.width; lowPic.height = L.back.height;
    const img = holed.getImageData(0, 0, L.back.width, L.back.height);
    for (let i = 0; i < img.data.length; i += 4) if (hm[i] > 127) img.data[i] = img.data[i + 1] = img.data[i + 2] = 0;
    lowPic.getContext("2d").putImageData(img, 0, 0);
    const low = Tags.flatMesh(lowPic, cell, toXY(lowPic), 0, POCKET);
    const back = Tags.flatMesh(L.back, cell, toXY(L.back), POCKET, BASE);
    const front = Tags.flatMesh(L.front, cell, toXY(L.front), BASE, BASE + RAISED);
    const closed = !!low && !!back && Tags.isClosed(low.tris) && Tags.isClosed(back.tris) && (!front || Tags.isClosed(front.tris));
    return { low, back, front, w: L.w, h: L.h, depth: BASE + RAISED, warn: L.warn, cap: L.cap, magnets: L.magnets, closed };
  }
  // how many separate pieces a picture has (the magnet must be one)
  function pieces(c) {
    const m = maskOf(c), cols = c.width, seen = new Uint8Array(m.length); let n = 0;
    for (let i = 0; i < m.length; i++) {
      if (!m[i] || seen[i]) continue; n++;
      const stack = [i]; seen[i] = 1;
      while (stack.length) { const j = stack.pop(), x = j % cols; for (const k of [j - cols, j + cols, x ? j - 1 : -1, x < cols - 1 ? j + 1 : -1]) if (k >= 0 && k < m.length && m[k] && !seen[k]) { seen[k] = 1; stack.push(k); } }
    }
    return n;
  }

  // ---- design codes (RTM1-) ----
  // { n: who the order is for, o: [ { s: shape, z: size, c: magnet colour, k: raised colour, r: 0 = no border (left out
  //   when there is one), l: [ { x, f: font key (code.js) } ] (one or two lines) } ] }
  const PREFIX = "RTM1-";
  const b64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64 = s => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
  async function pipe(bytes, stream) { const w = stream.writable.getWriter(); w.write(bytes); w.close(); return new Uint8Array(await new Response(stream.readable).arrayBuffer()); }
  const clean = (it, fonts) => {
    const l = (Array.isArray(it.l) ? it.l : []).slice(0, 2).map((x, i) => ({ x: String((x && x.x) || "").slice(0, MAX_CHARS[i]), f: fonts[x && x.f] ? x.f : "poppins" }));
    while (l.length < 2) l.push({ x: "", f: "poppins" });
    return { s: SHAPES[it.s] ? it.s : DEFAULTS.s, z: SIZES[it.z] ? it.z : DEFAULTS.z, c: String(it.c || DEFAULTS.c), k: String(it.k || DEFAULTS.k), r: it.r === 0 || it.r === false ? 0 : 1, l };
  };
  async function encode(design, fonts) {
    const slim = {}, name = String(design.n || "").trim().slice(0, 40);
    if (name) slim.n = name;
    slim.o = design.o.map(it => {
      const o = clean(it, fonts);
      o.l = o.l.filter((x, i) => x.x.trim() || (i === 0 && o.l[1].x.trim())).map(x => ({ x: x.x.trim(), f: x.f }));
      if (o.s === "name") o.l = o.l.slice(0, 1);
      if (o.r) delete o.r;
      return o;
    });
    return PREFIX + b64(await pipe(new TextEncoder().encode(JSON.stringify(slim)), new CompressionStream("deflate-raw")));
  }
  async function decode(text, fonts) {
    const m = String(text || "").match(/RTM(\d+)-([A-Za-z0-9_-]+)/);
    if (!m) throw new Error("there's no magnet code in that (it starts with RTM1-)");
    if (m[1] !== "1") throw new Error(`that's a newer kind of code (RTM${m[1]})`);
    let json;
    try { json = JSON.parse(new TextDecoder().decode(await pipe(unb64(m[2]), new DecompressionStream("deflate-raw")))); }
    catch { throw new Error("the code is incomplete or mistyped (copy the whole thing)"); }
    if (!json || !Array.isArray(json.o) || !json.o.length) throw new Error("the code has no magnets in it");
    return { code: PREFIX + m[2], n: String(json.n || "").slice(0, 40), o: json.o.map(it => clean(it, fonts)) };
  }

  return { SIZES, BASE, RAISED, MAG_D, MAG_T, POCKET, SHAPES, SHAPE_HINTS, MAX_CHARS, DEFAULTS, layout, parts, pieces, drawLine, PREFIX, clean, encode, decode };
})();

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
  const tidy = it => { const t = P.clean(it, F); while (t.l.length < 2) t.l.push({ x: "", f: P.fonts[1] }); if (!known(t.c)) t.c = blank().c; if (!known(t.k)) t.k = blank().k; return t; };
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
// Fridge magnets for the RT3D workspace (customiser v2, 2026-12-11). Shapes, sizes and RTM1- codes come from magnets.js.
// prices: a copy of the shop's on 2026-12-11, in cents, for this preview only
"use strict";

const Product = Plaque({
  storeKey: "rt3d-v2-magnets", one: "magnet", many: "magnets", engine: Magnets, depth: { base: Magnets.BASE, raised: Magnets.RAISED }, shapes: Magnets.SHAPES, sizeMm: Magnets.SIZES, maxChars: Magnets.MAX_CHARS, canBorder: true, cell: 0.12,
  lines: t => t.s === "name" ? [0] : [0, 1], fonts: ["lilita", "poppins"], sku: z => `RTM-${z}`, prices: { S: 795, M: 995, L: 1195 }, set: { of: 4, prices: { S: 2495, M: 3195, L: 3795 } }, backName: "Backing", trayColour: "#2f86d6",
  blank: pick => ({ s: "name", z: "M", c: pick("White"), k: pick("Blue"), r: 1 }), starter: pick => [{ s: "cloud", c: pick("Sky", "Baby Blue"), k: pick("White") }, [["Oscar", "lilita"], ["🚀 blast off", "poppins"]]],
  sizeWords: z => `${Magnets.SIZES[z] / 10} cm`, clean: Magnets.clean, encode: (n, o) => Magnets.encode({ n, o }, DesignCode.FONTS), decode: async s => { const d = await Magnets.decode(s, DesignCode.FONTS); return { n: d.n, items: d.o }; },
});
