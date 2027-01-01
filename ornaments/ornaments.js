// RT3D Christmas ornaments (2026-11-19): a flat ornament with a raised name, in two colours. Picked from the research on
// what personalised prints sell (reports\Popular personalised 3D print products.md, idea 2: name ornaments and stocking
// tags). Drawn as pictures in mm and turned into flat parts by the bag tags' outline maker (Tag Studio\web\tags.js).
// Two parts, printed face up: the ornament itself (BASE mm, its colour) and everything raised on its face (RAISED mm, the
// second colour): the name, an optional second line (a year, "Baby's first Christmas"), a border round the edge and a
// ring round the hanging hole. One colour change, so no purge tower is needed on a two-nozzle printer.
// Also holds the design codes (RTO1-), packed like the other designers' codes. Ornament Studio
// (Documents\Ornament Studio) loads this same file, so the customer's preview, the code and the print file always agree.
"use strict";

const Ornaments = (() => {
  // SIZES: how tall the ornament is (mm, its body, not counting the hanging loop). A stocking tag is that size across
  // its length's middle third; a name-shaped one has letters up to a third of it tall.
  const SIZES = { S: 60, M: 75, L: 90 };
  const BASE = 3, RAISED = 1.2;                 // thicknesses (mm)
  const HOLE = 4.5, RING = 2.8;                 // the hanging hole (a ribbon or hook goes through) and the tab round it
  const TAB = HOLE / 2 + RING;                  // the tab's radius
  const RIM_IN = 1.6, RIM_W = 1.4, CLEAR = 1.2; // the border: how far in from the edge, how wide, and the gap inside it
  const PAD = 1.5;                              // empty space round the picture
  const SHAPES = {
    bauble: "Bauble", star: "Star", tree: "Tree", stocking: "Stocking", bell: "Bell", heart: "Heart",
    name: "Name only", tag: "Stocking tag", surf: "Surfboard",
    cloudy: "Cloud", daisy: "Daisy", hexagon: "Hexagon", paw: "Paw", bone: "Bone", cat: "Cat", bear: "Bear", bunny: "Bunny",
  };
  const SHAPE_HINTS = {
    bauble: "The classic round bauble with its cap.", star: "A five-point star.", tree: "A Christmas tree.",
    stocking: "A stocking with the name on its cuff.", bell: "A bell.", heart: "A heart.",
    name: "Just the name, cut out round its letters, with a loop on top. Joined-up scripts look best.",
    tag: "A long tag with a hole at each end, to tie onto a stocking or a present.",
    surf: "An Aussie summer Christmas: a surfboard with the name along it.",
    cloudy: "A fluffy cloud.", daisy: "A daisy.", hexagon: "A six-sided tile.", paw: "A paw, for the pet's stocking.", bone: "A dog bone, for the dog.", cat: "A cat's face.", bear: "A bear's face.", bunny: "A bunny.",
  };
  const MAX_CHARS = [24, 30];                   // the name, the second line
  const DEFAULTS = { s: "bauble", z: "M", c: "Red", k: "White", r: 1 };

  // ---- pictures ----
  const canvasMm = (wmm, hmm, cell) => Tags.canvasMm(wmm, hmm, cell);
  const maskOf = c => { const d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data, m = new Uint8Array(c.width * c.height); for (let i = 0; i < m.length; i++) m[i] = d[i * 4] > 127 ? 1 : 0; return m; };
  function toCanvas(m, cols, rows) {
    const c = document.createElement("canvas"); c.width = cols; c.height = rows;
    const g = c.getContext("2d"), img = g.createImageData(cols, rows);
    for (let i = 0; i < m.length; i++) { const v = m[i] ? 255 : 0; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0); return c;
  }
  // Exact distances (Felzenszwalb): for every pixel, how far (in pixels) to the nearest pixel where m is `to`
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
  // the shape moved in by r pixels (what's left of it), or out by r pixels
  const shrunk = (m, cols, rows, r) => { const D = distances(m, cols, rows, 0), o = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) o[i] = m[i] && D[i] > r ? 1 : 0; return o; };
  const grown = (m, cols, rows, r) => { const D = distances(m, cols, rows, 1), o = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) o[i] = m[i] || D[i] <= r ? 1 : 0; return o; };

  // ---- text ----
  // How tall a font's capitals are, as a share of its size (so lines can be sized by their capitals)
  const capShares = new Map();
  function capShare(font) {
    if (capShares.has(font)) return capShares.get(font);
    const [weight, family] = String(font).includes("|") ? String(font).split("|") : ["", font];
    const g = document.createElement("canvas").getContext("2d"); g.font = `${weight ? weight + " " : ""}100px "${family}"`;
    const s = (g.measureText("H").actualBoundingBoxAscent || 72) / 100;
    if (document.fonts && document.fonts.check && document.fonts.check(g.font, "H")) capShares.set(font, s);
    return s;
  }
  // One line, centred on (cx, cy) by its capitals. Runs of letters are drawn whole (so script fonts keep their own joins,
  // the bag tags' engine draws letter by letter); icons (Emotes, typed as emoji) are drawn between them.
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
  // the lines as one block, the first line's capitals `cap` mm tall, the second 62% of that, centred on (cx, cy) and
  // turned by `rot` (the surfboard's name runs along it)
  const SECOND = 0.62, SPACE = 0.34;
  function drawBlock(g, lines, cap, cx, cy, rot = 0) {
    const caps = lines.map((_, i) => i ? cap * SECOND : cap), total = caps.reduce((s, c) => s + c, 0) + (lines.length > 1 ? cap * SPACE : 0);
    g.save(); g.translate(cx, cy); if (rot) g.rotate(rot);
    let y = -total / 2;
    lines.forEach((l, i) => { drawLine(g, l.x, l.font, caps[i], 0, y + caps[i] / 2); y += caps[i] + cap * SPACE; });
    g.restore();
  }

  // ---- shapes ----
  // Each shape is drawn in its own box (w x h mm, y down). hangs: where the hanging holes go; tab: the hole sits in a
  // round tab added on top (otherwise the holes are inside the shape); room: where the words may go (the whole shape
  // unless given); rot: the words' turn.
  const P = () => new Path2D();
  const rounded = (g, path, r) => { g.fill(path); g.save(); g.lineJoin = "round"; g.lineWidth = r * 2; g.strokeStyle = "#fff"; g.stroke(path); g.restore(); };
  function shapeOf(s, S) {
    if (s === "star") {
      const r0 = S / 1.85, rr = 1.6, ro = r0 - rr, ri = ro * 0.5, w = 2 * r0 * Math.sin(Math.PI * 2 / 5), h = r0 * (1 + Math.cos(Math.PI / 5)), cx = w / 2, cy = r0;
      const p = P();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? ri : ro; const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a); i ? p.lineTo(x, y) : p.moveTo(x, y); }
      p.closePath();
      return { w, h, body: g => rounded(g, p, rr), hangs: [[cx, TAB * 0.25]], tab: true, centre: [cx, cy + ri * 0.12] };
    }
    if (s === "tree") {
      const w = S * 0.8, h = S, rr = 1.4, p = P();
      const tier = (top, bottom, half) => { p.moveTo(w / 2, top); p.lineTo(w / 2 + half, bottom); p.lineTo(w / 2 - half, bottom); p.closePath(); };
      tier(rr, h * 0.4, w * 0.25); tier(h * 0.18, h * 0.64, w * 0.38); tier(h * 0.38, h * 0.86 - rr, w * 0.5 - rr);
      const trunk = P(); trunk.rect(w * 0.41, h * 0.8, w * 0.18, h * 0.2 - rr);
      return { w, h, body: g => { rounded(g, p, rr); rounded(g, trunk, rr); }, hangs: [[w / 2, TAB * 0.3]], tab: true };
    }
    if (s === "stocking") {
      const w = S * 0.8, h = S, cuff = P(), leg = P();
      cuff.roundRect(w * 0.03, 0, w * 0.66, h * 0.3, 3);
      leg.moveTo(w * 0.09, h * 0.2); leg.lineTo(w * 0.09, h * 0.66);
      leg.bezierCurveTo(w * 0.09, h * 0.93, w * 0.28, h, w * 0.48, h); leg.lineTo(w * 0.8, h);
      leg.bezierCurveTo(w * 0.97, h, w * 1.02, h * 0.86, w * 0.94, h * 0.78);
      leg.bezierCurveTo(w * 0.87, h * 0.71, w * 0.76, h * 0.69, w * 0.63, h * 0.62); leg.lineTo(w * 0.63, h * 0.2); leg.closePath();
      return { w, h, body: g => { g.fill(cuff); g.fill(leg); }, hangs: [[w * 0.36, -TAB * 0.3]], tab: true,
        room: g => g.fill(cuff), extra: g => g.fill(cuff) };   // the name sits on the cuff, which has its own border line
    }
    if (s === "bell") {
      const w = S * 0.86, h = S, p = P();
      p.moveTo(w / 2, h * 0.03);
      p.bezierCurveTo(w * 0.22, h * 0.03, w * 0.17, h * 0.2, w * 0.17, h * 0.42);
      p.bezierCurveTo(w * 0.17, h * 0.62, w * 0.12, h * 0.73, w * 0.01, h * 0.83);
      p.lineTo(w * 0.99, h * 0.83);
      p.bezierCurveTo(w * 0.88, h * 0.73, w * 0.83, h * 0.62, w * 0.83, h * 0.42);
      p.bezierCurveTo(w * 0.83, h * 0.2, w * 0.78, h * 0.03, w / 2, h * 0.03); p.closePath();
      const lip = P(); lip.roundRect(0, h * 0.79, w, h * 0.09, h * 0.04);
      const clapper = P(); clapper.arc(w / 2, h * 0.9, h * 0.095, 0, Math.PI * 2);
      return { w, h, body: g => { g.fill(p); g.fill(lip); g.fill(clapper); }, hangs: [[w / 2, h * 0.03 - TAB * 0.3]], tab: true,
        room: g => g.fill(p), centre: [w / 2, h * 0.5] };
    }
    if (s === "heart") {
      const w = S * 1.04, h = S, p = P();
      p.addPath(new Path2D("M12 21.2C7.4 17.6 2.5 13.6 2.5 8.9 2.5 5.9 4.8 3.6 7.6 3.6c1.8 0 3.4.9 4.4 2.4 1-1.5 2.6-2.4 4.4-2.4 2.8 0 5.1 2.3 5.1 5.3 0 4.7-4.9 8.7-9.5 12.3z"), new DOMMatrix().scale(w / 19, h / 17.6).translate(-2.5, -3.6));
      return { w, h, body: g => g.fill(p), hangs: [[w / 2, h * 0.11]], tab: true, centre: [w / 2, h * 0.42] };
    }
    if (s === "tag") {
      const w = S * 1.5, h = S * 0.52, p = P(), at = RIM_IN + RIM_W + 0.9 + HOLE / 2 + 2;
      p.roundRect(0, 0, w, h, h * 0.24);
      return { w, h, body: g => g.fill(p), hangs: [[at, h / 2], [w - at, h / 2]], tab: false };
    }
    if (s === "surf") {
      const w = S * 0.4, h = S, p = P();
      p.moveTo(w / 2, 0);
      p.bezierCurveTo(w * 0.93, h * 0.12, w, h * 0.45, w * 0.96, h * 0.74); p.bezierCurveTo(w * 0.92, h * 0.93, w * 0.72, h, w / 2, h);
      p.bezierCurveTo(w * 0.28, h, w * 0.08, h * 0.93, w * 0.04, h * 0.74); p.bezierCurveTo(0, h * 0.45, w * 0.07, h * 0.12, w / 2, 0); p.closePath();
      return { w, h, body: g => g.fill(p), hangs: [[w / 2, TAB * 0.45]], tab: true, rot: -Math.PI / 2, centre: [w / 2, h * 0.53] };
    }
    // traced shapes (2026-12-26). tall: height for the size; top: where the outline is under the hanging tab; mid: the words
    const T = { cloudy: { tall: 0.75 }, daisy: { tall: 1 }, hexagon: { tall: 0.9 }, paw: { tall: 1, top: 0.05, mid: 0.64 }, bone: { tall: 0.75, top: 0.25 }, cat: { tall: 0.92, top: 0.17, mid: 0.6 },
      bear: { tall: 0.95, top: 0.07, mid: 0.6 }, bunny: { tall: 1.2, top: 0.31, mid: 0.68 } }[s];
    if (T) {
      const h = S * T.tall, w = h * Tags.canva[s].a, p = Tags.canvaPath(s, 0, 0, w, h);
      return { w, h, body: g => g.fill(p), hangs: [[w / 2, h * (T.top || 0) - TAB * 0.3]], tab: true, centre: [w / 2, h * (T.mid || 0.5)] };
    }
    // bauble (the default)
    const w = S * 0.88, h = S, p = P(), cap = P();
    p.arc(w / 2, h - w / 2, w / 2, 0, Math.PI * 2);
    cap.roundRect(w * 0.35, 0, w * 0.3, h * 0.16, 1.2);
    return { w, h, body: g => { g.fill(p); g.fill(cap); }, hangs: [[w / 2, -TAB * 0.25]], tab: true, room: g => g.fill(p), centre: [w / 2, h - w / 2] };
  }

  // ---- layout ----
  // o: { s, z, r (1 = border), l: [{ x, font }] (font = engine font string, e.g. "400|Pacifico") }
  // returns { back, front (canvases, white on black), cell, w, h (mm), warn, cap (the name's capitals, mm) }
  function layout(o, cell = 0.1) {
    const S = SIZES[o.z] || SIZES.M, warn = [];
    const lines = (o.l || []).filter(l => l && String(l.x || "").trim()).map(l => ({ x: String(l.x).trim(), font: l.font })).slice(0, o.s === "name" ? 1 : 2);
    if (o.s === "name") return nameLayout(o, S, lines[0] || { x: "Name", font: "400|Pacifico" }, cell, warn);
    const sh = shapeOf(o.s, S), top = sh.tab ? TAB * 1.3 : 0;
    const W = sh.w + 2 * PAD, H = sh.h + top + 2 * PAD, ox = PAD, oy = PAD + top;
    const pic = draw => { const p = canvasMm(W, H, cell); p.g.save(); p.g.translate(ox, oy); draw(p.g); p.g.restore(); return p; };
    const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell), px = mm => mm / cell;
    const holes = sh.hangs.map(([x, y]) => [ox + x, oy + y]);
    const circles = (r, list = holes) => { const p = canvasMm(W, H, cell); for (const [x, y] of list) { p.g.beginPath(); p.g.arc(x, y, r, 0, Math.PI * 2); p.g.fill(); } return maskOf(p.c); };
    // the ornament: its shape and the hanging tabs, less the holes
    const body = maskOf(pic(sh.body).c);
    if (sh.tab) { const t = circles(TAB); for (let i = 0; i < body.length; i++) body[i] |= t[i]; }
    const hole = circles(HOLE / 2), back = new Uint8Array(body.length);
    for (let i = 0; i < back.length; i++) back[i] = body[i] && !hole[i] ? 1 : 0;
    // the raised face: a border inside the edge, a ring round each hole, and the words
    const front = new Uint8Array(body.length), keepOut = circles(TAB + 0.6);
    if (o.r) {
      const ring = (m, a, b) => { const A = shrunk(m, cols, rows, px(a)), B = shrunk(m, cols, rows, px(b)); for (let i = 0; i < front.length; i++) if (A[i] && !B[i] && !keepOut[i]) front[i] = 1; };
      const shape = maskOf(pic(sh.body).c);
      ring(shape, RIM_IN, RIM_IN + RIM_W);
      if (sh.extra) ring(maskOf(pic(sh.extra).c), RIM_IN, RIM_IN + RIM_W);
      const outer = circles(TAB - 0.5), inner = circles(HOLE / 2 + 0.6);
      for (let i = 0; i < front.length; i++) if (outer[i] && !inner[i]) front[i] = 1;
    }
    // the words: as big as they'll go inside the border (tried on a coarse picture), the second line smaller
    let cap = 0;
    if (lines.length) {
      const coarse = Math.max(cell, 0.3), cc = Math.ceil(W / coarse), cr = Math.ceil(H / coarse);
      const roomPic = canvasMm(W, H, coarse); roomPic.g.save(); roomPic.g.translate(ox, oy); (sh.room || sh.body)(roomPic.g); roomPic.g.restore();
      const inset = o.r ? RIM_IN + RIM_W + CLEAR : RIM_IN + 0.4;
      let room = shrunk(maskOf(roomPic.c), cc, cr, inset / coarse);
      const out = canvasMm(W, H, coarse); for (const [x, y] of holes) { out.g.beginPath(); out.g.arc(x, y, TAB + CLEAR, 0, Math.PI * 2); out.g.fill(); }
      const no = maskOf(out.c); room = room.map((v, i) => v && !no[i] ? 1 : 0);
      // the words' middle: given, or the middle of the room
      let [cx, cy] = sh.centre ? [ox + sh.centre[0], oy + sh.centre[1]] : (() => { let sx = 0, sy = 0, n = 0; room.forEach((v, i) => { if (v) { sx += i % cc; sy += (i / cc) | 0; n++; } }); return n ? [(sx / n + 0.5) * coarse, (sy / n + 0.5) * coarse] : [W / 2, H / 2]; })();
      const fits = c => {
        const t = canvasMm(W, H, coarse); drawBlock(t.g, lines, c, cx, cy, sh.rot);
        const a = t.g.getImageData(0, 0, t.c.width, t.c.height).data;
        for (let i = 0; i < room.length; i++) if (a[i * 4] > 90 && !room[i]) return false;
        return true;
      };
      const most = S * (o.s === "tag" ? 0.24 : o.s === "surf" ? 0.2 : 0.3);
      let lo = 1.5, hi = most;
      if (!fits(lo)) { cap = lo; warn.push(`"${lines.map(l => l.x).join(" / ")}" is too long for this ornament: try shorter words, a narrower font or a bigger size.`); }
      else if (fits(hi)) cap = hi;
      else { for (let n = 0; n < 10; n++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; } cap = lo; }
      if (cap < 5 && cap > 1.5) warn.push(`The words come out only ${cap.toFixed(1)} mm tall: a shorter line or a bigger size will print crisper.`);
      const t = canvasMm(W, H, cell); drawBlock(t.g, lines, cap, cx, cy, sh.rot);
      const m = maskOf(t.c); for (let i = 0; i < front.length; i++) if (m[i] && body[i] && !keepOut[i]) front[i] = 1;
    }
    return { back: toCanvas(back, cols, rows), front: toCanvas(front, cols, rows), cell, w: W, h: H, warn, cap };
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
  // A name-shaped ornament: the name, its outline grown out into a backing, and a tab with the hole on top in the middle
  function nameLayout(o, S, line, cell, warn) {
    const margin = 2.2 + S * 0.012, longest = S * 1.6;
    let cap = S * 0.34;
    const g0 = document.createElement("canvas").getContext("2d"), wide = drawLine(g0, line.x, line.font, cap, 0, 0, true);
    if (wide > longest) cap *= longest / wide;
    if (cap < 9) warn.push(`"${line.x}" is long for this size: its letters come out ${cap.toFixed(1)} mm tall. Try a bigger size.`);
    const tw = Math.min(wide * cap / (S * 0.34), longest), top = TAB * 2 + margin;
    const W = tw + 2 * (margin + PAD) + cap * 0.6, H = cap * 2.1 + 2 * (margin + PAD) + top, cx = W / 2, cy = PAD + top + margin + cap * 0.85;
    const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
    const t = canvasMm(W, H, cell); drawLine(t.g, line.x, line.font, cap, cx, cy);
    const front = maskOf(t.c), back = grown(front, cols, rows, margin / cell);
    // a spine through the middle of the name (behind the letters), so a space or an icon never leaves a loose piece
    const spine = canvasMm(W, H, cell); spine.g.fillRect(cx - tw / 2, cy - cap * 0.2, tw, cap * 0.4);
    addSpine(back, maskOf(spine.c), cols, rows);
    // the tab: just above the backing's top edge round the middle, joined down to the spine
    let topRow = rows;
    for (let y = 0; y < rows && topRow === rows; y++) for (let x = Math.floor((cx - TAB) / cell); x <= Math.ceil((cx + TAB) / cell); x++) if (back[y * cols + x]) { topRow = y; break; }
    const hy = topRow * cell - TAB * 0.45, tab = canvasMm(W, H, cell);
    tab.g.beginPath(); tab.g.arc(cx, hy, TAB, 0, Math.PI * 2); tab.g.fill(); tab.g.fillRect(cx - TAB * 0.45, hy, TAB * 0.9, cy - hy);
    const hole = canvasMm(W, H, cell); hole.g.beginPath(); hole.g.arc(cx, hy, HOLE / 2, 0, Math.PI * 2); hole.g.fill();
    const tm = maskOf(tab.c), hm = maskOf(hole.c);
    for (let i = 0; i < back.length; i++) { if (tm[i]) back[i] = 1; if (hm[i]) back[i] = 0; }
    // trim the empty space above
    const first = Math.max(0, Math.floor((hy - TAB - PAD) / cell)), h2 = rows - first;
    return { back: toCanvas(back.subarray(first * cols), cols, h2), front: toCanvas(front.subarray(first * cols), cols, h2), cell, w: W, h: h2 * cell, warn, cap };
  }

  // ---- parts ----
  // the two parts as closed meshes, centred on (0, 0), lying on the bed face up: the ornament 0 to BASE, the raised face
  // BASE to BASE + RAISED
  function parts(o, cell = 0.1) {
    const L = layout(o, cell);
    const toXY = c => (u, v) => [u - L.w / 2, v - (c.height * cell - L.h) - L.h / 2];
    const back = Tags.flatMesh(L.back, cell, toXY(L.back), 0, BASE);
    const front = Tags.flatMesh(L.front, cell, toXY(L.front), BASE, BASE + RAISED);
    const closed = !!back && Tags.isClosed(back.tris) && (!front || Tags.isClosed(front.tris));
    return { back, front, w: L.w, h: L.h, depth: BASE + RAISED, warn: L.warn, cap: L.cap, closed };
  }
  // how many separate pieces a picture has (the ornament must be one)
  function pieces(c) {
    const m = maskOf(c), cols = c.width, rows = c.height, seen = new Uint8Array(m.length); let n = 0;
    for (let i = 0; i < m.length; i++) {
      if (!m[i] || seen[i]) continue; n++;
      const stack = [i]; seen[i] = 1;
      while (stack.length) { const j = stack.pop(), x = j % cols; for (const k of [j - cols, j + cols, x ? j - 1 : -1, x < cols - 1 ? j + 1 : -1]) if (k >= 0 && k < m.length && m[k] && !seen[k]) { seen[k] = 1; stack.push(k); } }
    }
    return n;
  }

  // ---- design codes (RTO1-) ----
  // { n: who the order is for, o: [ { s: shape, z: size, c: ornament colour, k: raised colour, r: 0 = no border (left
  //   out when there is one), l: [ { x, f: font key (code.js) } ] (one or two lines) } ] }
  const PREFIX = "RTO1-";
  const b64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64 = s => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
  async function pipe(bytes, stream) { const w = stream.writable.getWriter(); w.write(bytes); w.close(); return new Uint8Array(await new Response(stream.readable).arrayBuffer()); }
  const clean = (it, fonts) => {
    const l = (Array.isArray(it.l) ? it.l : []).slice(0, 2).map((x, i) => ({ x: String((x && x.x) || "").slice(0, MAX_CHARS[i]), f: fonts[x && x.f] ? x.f : i ? "poppins" : "pacifico" }));
    while (l.length < 2) l.push({ x: "", f: l.length ? "poppins" : "pacifico" });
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
    const m = String(text || "").match(/RTO(\d+)-([A-Za-z0-9_-]+)/);
    if (!m) throw new Error("there's no ornament code in that (it starts with RTO1-)");
    if (m[1] !== "1") throw new Error(`that's a newer kind of code (RTO${m[1]})`);
    let json;
    try { json = JSON.parse(new TextDecoder().decode(await pipe(unb64(m[2]), new DecompressionStream("deflate-raw")))); }
    catch { throw new Error("the code is incomplete or mistyped (copy the whole thing)"); }
    if (!json || !Array.isArray(json.o) || !json.o.length) throw new Error("the code has no ornaments in it");
    return { code: PREFIX + m[2], n: String(json.n || "").slice(0, 40), o: json.o.map(it => clean(it, fonts)) };
  }

  return { SIZES, BASE, RAISED, HOLE, SHAPES, SHAPE_HINTS, MAX_CHARS, DEFAULTS, layout, parts, pieces, drawLine, PREFIX, clean, encode, decode };
})();
