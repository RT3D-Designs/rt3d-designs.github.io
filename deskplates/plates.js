// RT3D name desk plates (2026-11-20): a flat name plate with raised words, in two colours, and a stand it slots into.
// Picked from the research on what personalised prints sell (reports\Popular personalised 3D print products.md, idea 1:
// name desk plates for teachers, offices and gamers). Built on the ornaments' engine (ornaments\ornaments.js): the plate is
// drawn as a picture in mm and turned into flat parts by the bag tags' outline maker (Tag Studio\web\tags.js).
// Three parts, all printed lying down with no supports:
//  - the plate (BASE mm, its colour), with a tongue along the bottom edge that goes into the stand's slot
//  - everything raised on its face (RAISED mm, the second colour): the words and a border. One colour change.
//  - the stand (the plate's colour): a low bar with a slot that holds the plate leaning back LEAN degrees
// Also holds the design codes (RTD1-), packed like the other designers' codes. Plate Studio (Documents\Plate Studio)
// loads this same file, so the customer's preview, the code and the print file always agree.
"use strict";

const Plates = (() => {
  // SIZES: the plate's face, width x height (mm), not counting the tongue hidden in the stand
  const SIZES = { S: [150, 45], M: [200, 55], L: [250, 65] };
  const BASE = 4, RAISED = 1.2;                   // thicknesses (mm)
  const RIM_IN = 2, RIM_W = 1.6, CLEAR = 1.6;     // the border: how far in from the edge, how wide, and the gap inside it
  const PAD = 1.5;                                // empty space round the picture
  // the stand: how far the plate leans back, the slot (the plate's thickness plus room to slide in), the bar's size
  const LEAN = 15, SLOT_FIT = 0.45, STAND_D = 34, STAND_H = 12, FLOOR = 2.5;
  const TONGUE = (STAND_H - FLOOR) / Math.cos(LEAN * Math.PI / 180) - 0.4;   // how far the plate goes into the slot
  const SHAPES = { rounded: "Rounded", pill: "Pill", ticket: "Ticket", arch: "Arch top" };
  const SHAPE_HINTS = {
    rounded: "A classic plate with softly rounded corners.", pill: "Fully rounded ends, like a capsule.",
    ticket: "Scooped-in corners, like an old-style name plate.", arch: "A gentle arch across the top.",
  };
  const MAX_CHARS = [24, 36];                     // the name, the second line
  const DEFAULTS = { s: "rounded", z: "M", c: "White", k: "Navy", r: 1 };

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
  // the lines as one block, the name's capitals `cap` mm tall, the second line SECOND of that, centred on (cx, cy)
  const SECOND = 0.5, SPACE = 0.42;
  function drawBlock(g, lines, cap, cx, cy) {
    const caps = lines.map((_, i) => i ? cap * SECOND : cap), total = caps.reduce((s, c) => s + c, 0) + (lines.length > 1 ? cap * SPACE : 0);
    let y = cy - total / 2;
    lines.forEach((l, i) => { drawLine(g, l.x, l.font, caps[i], cx, y + caps[i] / 2); y += caps[i] + cap * SPACE; });
  }

  // ---- shapes: each drawn in its own w x h box (mm, y down). flat: how much of the bottom edge is straight (the tongue
  // and stand go there); centre: where the words' middle goes (the middle unless given) ----
  function shapeOf(s, w, h) {
    const p = new Path2D();
    if (s === "pill") { p.roundRect(0, 0, w, h, h / 2); return { p, flat: w - h }; }
    if (s === "ticket") {
      const r = h * 0.24;
      p.moveTo(r, 0); p.lineTo(w - r, 0); p.arc(w, 0, r, Math.PI, Math.PI / 2, true); p.lineTo(w, h - r);
      p.arc(w, h, r, Math.PI * 1.5, Math.PI, true); p.lineTo(r, h); p.arc(0, h, r, 0, -Math.PI / 2, true);
      p.lineTo(0, r); p.arc(0, 0, r, Math.PI / 2, 0, true); p.closePath();
      return { p, flat: w - 2 * r, soft: 1 };
    }
    if (s === "arch") {
      const a = h * 0.26, r = 4;
      p.moveTo(0, a); p.quadraticCurveTo(w / 2, -a, w, a); p.lineTo(w, h - r); p.arcTo(w, h, w - r, h, r); p.lineTo(r, h); p.arcTo(0, h, 0, h - r, r); p.closePath();
      return { p, flat: w - 2 * r, centre: [w / 2, h * 0.57], soft: 1 };
    }
    const r = h * 0.18; p.roundRect(0, 0, w, h, r);   // rounded (the default)
    return { p, flat: w - 2 * r };
  }
  // the stand's length: the tongue's width, which fits the straight part of the plate's bottom edge
  const standLength = (sh, w) => Math.round(Math.min(w * 0.7, sh.flat - 6));

  // ---- layout ----
  // o: { s, z, r (1 = border), l: [{ x, font }] (font = engine font string, e.g. "700|Poppins") }
  // returns { back, front (canvases, white on black), cell, w, h (mm, the whole picture with the tongue), face: [w, h],
  //   tongue: [width, height], warn, cap (the name's capitals, mm) }
  function layout(o, cell = 0.1) {
    const [fw, fh] = SIZES[o.z] || SIZES.M, warn = [];
    const lines = (o.l || []).filter(l => l && String(l.x || "").trim()).map(l => ({ x: String(l.x).trim(), font: l.font })).slice(0, 2);
    const sh = shapeOf(o.s, fw, fh), tw = standLength(sh, fw);
    const W = fw + 2 * PAD, H = fh + TONGUE + 2 * PAD, ox = PAD, oy = PAD;
    const cols = Math.ceil(W / cell), rows = Math.ceil(H / cell), px = mm => mm / cell;
    const pic = draw => { const p = canvasMm(W, H, cell); p.g.save(); p.g.translate(ox, oy); draw(p.g); p.g.restore(); return p; };
    const drawFace = g => { g.fill(sh.p); if (sh.soft) { g.save(); g.lineJoin = "round"; g.lineWidth = 2 * sh.soft; g.strokeStyle = "#fff"; g.stroke(sh.p); g.restore(); } };
    // the plate: its face and the tongue below it (overlapping the face a little so they're one piece)
    const face = maskOf(pic(drawFace).c);
    const back = maskOf(pic(g => { drawFace(g); g.fillRect((fw - tw) / 2, fh - 3, tw, TONGUE + 3); }).c);
    // the raised face: a border inside the edge, and the words
    const front = new Uint8Array(back.length);
    if (o.r) { const A = shrunk(face, cols, rows, px(RIM_IN)), B = shrunk(face, cols, rows, px(RIM_IN + RIM_W)); for (let i = 0; i < front.length; i++) if (A[i] && !B[i]) front[i] = 1; }
    let cap = 0;
    if (lines.length) {
      const coarse = Math.max(cell, 0.3), cc = Math.ceil(W / coarse), cr = Math.ceil(H / coarse);
      const roomPic = canvasMm(W, H, coarse); roomPic.g.save(); roomPic.g.translate(ox, oy); drawFace(roomPic.g); roomPic.g.restore();
      const inset = o.r ? RIM_IN + RIM_W + CLEAR : RIM_IN + 1;
      const room = shrunk(maskOf(roomPic.c), cc, cr, inset / coarse);
      const [cx, cy] = sh.centre ? [ox + sh.centre[0], oy + sh.centre[1]] : [ox + fw / 2, oy + fh / 2];
      const fits = c => {
        const t = canvasMm(W, H, coarse); drawBlock(t.g, lines, c, cx, cy);
        const a = t.g.getImageData(0, 0, t.c.width, t.c.height).data;
        for (let i = 0; i < room.length; i++) if (a[i * 4] > 90 && !room[i]) return false;
        return true;
      };
      const most = fh * (lines.length > 1 ? 0.5 : 0.56);
      let lo = 2, hi = most;
      if (!fits(lo)) { cap = lo; warn.push(`"${lines.map(l => l.x).join(" / ")}" is too long for this plate: try shorter words, a narrower font or a bigger size.`); }
      else if (fits(hi)) cap = hi;
      else { for (let n = 0; n < 10; n++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; } cap = lo; }
      if (lines.length > 1 && cap * SECOND < 4 && cap > 2) warn.push(`The second line comes out only ${(cap * SECOND).toFixed(1)} mm tall: a shorter second line or a bigger size will print crisper.`);
      else if (cap < 7 && cap > 2) warn.push(`The name comes out only ${cap.toFixed(1)} mm tall: shorter words or a bigger size will look better.`);
      const t = canvasMm(W, H, cell); drawBlock(t.g, lines, cap, cx, cy);
      const m = maskOf(t.c); for (let i = 0; i < front.length; i++) if (m[i] && face[i]) front[i] = 1;
    }
    return { back: toCanvas(back, cols, rows), front: toCanvas(front, cols, rows), cell, w: W, h: H, face: [fw, fh], tongue: [tw, TONGUE], warn, cap };
  }

  // ---- the stand: its side view (a low bar, its front top bevelled, with the slanted slot), made flat and then turned so
  // it lies along X: depth along Y (front at -Y), height up Z ----
  const RAD = Math.PI / 180;
  function standProfile() {
    const a = LEAN * RAD, slotW = (BASE + SLOT_FIT) / Math.cos(a), sink = (STAND_H - FLOOR) * Math.tan(a), yt = STAND_D * 0.46;
    // (depth from the front, height) round the outside, the slot cut down from the top
    return [[0, 0], [STAND_D, 0], [STAND_D, STAND_H - 1.5], [STAND_D - 1.5, STAND_H], [yt + slotW / 2, STAND_H], [yt + slotW / 2 - sink, FLOOR],
      [yt - slotW / 2 - sink, FLOOR], [yt - slotW / 2, STAND_H], [7, STAND_H], [0, STAND_H - 5]];
  }
  function standMesh(length, cell = 0.05) {
    const pts = standProfile(), W = STAND_D + 2 * PAD, H = STAND_H + 2 * PAD;
    const p = canvasMm(W, H, cell); p.g.beginPath(); pts.forEach(([y, z], i) => p.g[i ? "lineTo" : "moveTo"](PAD + y, PAD + STAND_H - z)); p.g.closePath(); p.g.fill();
    const top = p.c.height * cell - PAD - STAND_H;   // the outline maker measures up from the picture's bottom
    const m = Tags.flatMesh(p.c, cell, (u, v) => [u, v], 0, length);
    if (!m) return null;
    const v = m.verts, out = new Array(v.length);
    for (let i = 0; i < v.length; i += 3) { out[i] = v[i + 2] - length / 2; out[i + 1] = v[i] - PAD - STAND_D / 2; out[i + 2] = v[i + 1] - top; }
    let tris = m.tris;
    if (volume(out, tris) < 0) { tris = tris.slice(); for (let i = 0; i < tris.length; i += 3) [tris[i + 1], tris[i + 2]] = [tris[i + 2], tris[i + 1]]; }
    return { verts: out, tris };
  }
  function volume(v, t) {
    let s = 0;
    for (let i = 0; i < t.length; i += 3) {
      const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3;
      s += v[a] * (v[b + 1] * v[c + 2] - v[b + 2] * v[c + 1]) - v[a + 1] * (v[b] * v[c + 2] - v[b + 2] * v[c]) + v[a + 2] * (v[b] * v[c + 1] - v[b + 1] * v[c]);
    }
    return s / 6;
  }
  // where the plate sits in the stand (for previews): the slot's middle line at the slot floor, as (depth, height) from the
  // stand's centre line and the desk
  function slotFoot() { const a = LEAN * RAD, yt = STAND_D * 0.46; return [yt - (STAND_H - FLOOR) * Math.tan(a) - STAND_D / 2, FLOOR]; }

  // ---- parts ----
  // the plate's two parts as closed meshes, centred on (0, 0), lying on the bed face up (the plate 0 to BASE, the raised
  // face BASE to BASE + RAISED), and the stand lying along X centred on (0, 0)
  function parts(o, cell = 0.1) {
    const L = layout(o, cell);
    const toXY = c => (u, v) => [u - L.w / 2, v - (c.height * cell - L.h) - L.h / 2];
    const back = Tags.flatMesh(L.back, cell, toXY(L.back), 0, BASE);
    const front = Tags.flatMesh(L.front, cell, toXY(L.front), BASE, BASE + RAISED);
    const stand = standMesh(L.tongue[0]);
    const closed = !!back && !!stand && Tags.isClosed(back.tris) && Tags.isClosed(stand.tris) && (!front || Tags.isClosed(front.tris));
    return { back, front, stand, w: L.w, h: L.h, face: L.face, tongue: L.tongue, depth: BASE + RAISED, warn: L.warn, cap: L.cap, closed };
  }
  // The plate standing in its stand, for previews: returns a function turning the plate's flat mesh coordinates (as parts()
  // makes them) into the scene's (x across, y depth with the front at -y, z up), and the stand's (which only moves).
  function standing(p) {
    // the tongue's bottom edge in plate coordinates; leaning back, its back corner touches the slot floor first
    const a = LEAN * RAD, [fy, f0] = slotFoot(), fz = f0 + BASE / 2 * Math.sin(a), bottom = -p.h / 2 + PAD;
    const plate = (x, y, z) => { const up = y - bottom, out = z - BASE / 2; return [x, fy + up * Math.sin(a) - out * Math.cos(a), fz + up * Math.cos(a) + out * Math.sin(a)]; };
    const stand = (x, y, z) => [x, y, z];
    const top = fz + (p.h - 2 * PAD) * Math.cos(a) + BASE;
    return { plate, stand, height: top };
  }
  // how many separate pieces a picture has (the plate must be one)
  function pieces(c) {
    const m = maskOf(c), cols = c.width, seen = new Uint8Array(m.length); let n = 0;
    for (let i = 0; i < m.length; i++) {
      if (!m[i] || seen[i]) continue; n++;
      const stack = [i]; seen[i] = 1;
      while (stack.length) { const j = stack.pop(), x = j % cols; for (const k of [j - cols, j + cols, x ? j - 1 : -1, x < cols - 1 ? j + 1 : -1]) if (k >= 0 && k < m.length && m[k] && !seen[k]) { seen[k] = 1; stack.push(k); } }
    }
    return n;
  }

  // ---- design codes (RTD1-) ----
  // { n: who the order is for, o: [ { s: shape, z: size, c: plate colour, k: raised colour, r: 0 = no border (left out
  //   when there is one), l: [ { x, f: font key (code.js) } ] (one or two lines) } ] }
  const PREFIX = "RTD1-";
  const b64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64 = s => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
  async function pipe(bytes, stream) { const w = stream.writable.getWriter(); w.write(bytes); w.close(); return new Uint8Array(await new Response(stream.readable).arrayBuffer()); }
  const clean = (it, fonts) => {
    const l = (Array.isArray(it.l) ? it.l : []).slice(0, 2).map((x, i) => ({ x: String((x && x.x) || "").slice(0, MAX_CHARS[i]), f: fonts[x && x.f] ? x.f : i ? "poppins" : "poppins" }));
    while (l.length < 2) l.push({ x: "", f: "poppins" });
    return { s: SHAPES[it.s] ? it.s : DEFAULTS.s, z: SIZES[it.z] ? it.z : DEFAULTS.z, c: String(it.c || DEFAULTS.c), k: String(it.k || DEFAULTS.k), r: it.r === 0 || it.r === false ? 0 : 1, l };
  };
  async function encode(design, fonts) {
    const slim = {}, name = String(design.n || "").trim().slice(0, 40);
    if (name) slim.n = name;
    slim.o = design.o.map(it => {
      const o = clean(it, fonts);
      o.l = o.l.filter((x, i) => x.x.trim() || (i === 0 && o.l[1].x.trim())).map(x => ({ x: x.x.trim(), f: x.f }));
      if (o.r) delete o.r;
      return o;
    });
    return PREFIX + b64(await pipe(new TextEncoder().encode(JSON.stringify(slim)), new CompressionStream("deflate-raw")));
  }
  async function decode(text, fonts) {
    const m = String(text || "").match(/RTD(\d+)-([A-Za-z0-9_-]+)/);
    if (!m) throw new Error("there's no desk plate code in that (it starts with RTD1-)");
    if (m[1] !== "1") throw new Error(`that's a newer kind of code (RTD${m[1]})`);
    let json;
    try { json = JSON.parse(new TextDecoder().decode(await pipe(unb64(m[2]), new DecompressionStream("deflate-raw")))); }
    catch { throw new Error("the code is incomplete or mistyped (copy the whole thing)"); }
    if (!json || !Array.isArray(json.o) || !json.o.length) throw new Error("the code has no desk plates in it");
    return { code: PREFIX + m[2], n: String(json.n || "").slice(0, 40), o: json.o.map(it => clean(it, fonts)) };
  }

  return { SIZES, BASE, RAISED, LEAN, STAND_D, STAND_H, SHAPES, SHAPE_HINTS, MAX_CHARS, DEFAULTS, layout, parts, standing, standMesh, pieces, drawLine, PREFIX, clean, encode, decode };
})();
