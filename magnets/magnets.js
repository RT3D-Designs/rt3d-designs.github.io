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
  const SHAPES = { name: "Name only", tag: "Locker tag", circle: "Circle", heart: "Heart", star: "Star", cloud: "Cloud", daisy: "Daisy", hexagon: "Hexagon", paw: "Paw", bone: "Bone", cat: "Cat", bear: "Bear", bunny: "Bunny" };
  const SHAPE_HINTS = {
    name: "Just the name, cut out round its letters. Bold, chunky fonts look best.",
    tag: "A tag with rounded corners: for lockers, the fridge or a filing cabinet.",
    circle: "A round magnet.", heart: "A heart.", star: "A five-point star.", cloud: "A fluffy cloud.",
    daisy: "A daisy.", hexagon: "A six-sided tile.", paw: "A paw.", bone: "A dog bone.", cat: "A cat's face.", bear: "A bear's face.", bunny: "A bunny.",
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
    // traced shapes (2026-12-26). tall: height for the size; mid: how far down the words and magnet sit; two: two magnets
    const T = { daisy: { tall: 1.1 }, hexagon: { tall: 1 }, paw: { tall: 1.15, mid: 0.64 }, bone: { tall: 1, two: 1 }, cat: { tall: 1.1, mid: 0.6 }, bear: { tall: 1.12, mid: 0.6 }, bunny: { tall: 1.3, mid: 0.68 } }[s];
    if (T) {
      const h = S * T.tall, w = h * Tags.canva[s].a, y = h * (T.mid || 0.5), p = Tags.canvaPath(s, 0, 0, w, h);
      return { w, h, body: g => g.fill(p), mags: T.two ? [[w * 0.3, y], [w * 0.7, y]] : [[w / 2, y]], centre: [w / 2, y] };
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
