// RT3D initials (2026-11-16): one big capital letter with a name across it. Drawn as pictures in mm and turned into
// parts by the bag tags' outline maker (tags.js), so the letter and name use any font the page can show.
// Also holds the design codes (RTI1-), packed the same way as the other designers' codes in code.js, and what gets
// printed (printParts). Initials Studio (Documents\Initials Studio) loads this same file, so the customer's preview, the
// code and the print file always agree.
"use strict";

const Initials = (() => {
  // SIZES: how tall the capital stands (mm). The rest are shares of that height: DEPTH how thick the capital is,
  // CHAMFER the 45° bevel round its front edge, RAISE how far a proud name stands off the face, ONPLATE how far the
  // letters stand off a backing. First guesses for the preview; the print sizes are the user's call.
  const SIZES = { S: 100, M: 150, L: 200 }, DEPTH = 0.12, CHAMFER = 0.02, RAISE = 0.022, ONPLATE = 0.012;
  // How it's made (the user's call, 2026-11-16): the name prints as its own piece and is glued into a pocket of its own
  // shape cut into the letter's face. It stands proud of the face and may overhang the letter; the pocket is only where it
  // crosses the letter. POCKET = how deep the pocket is, GAP = the clearance all round the name so it drops in (mm). Both
  // are first guesses until a test print. (An "inset" style, level with the face, was taken out on 2026-11-17 at the
  // user's call: it didn't work. Old codes that ask for it are read as proud.)
  // The name must hold together as one piece (the user's rules, 2026-11-17). A joined-up script runs together, so it
  // goes straight on the capital with no backing. Any other font is separate letters that would float where they hang
  // off the capital, so a proud name in one always comes on a backing: the name's outline grown outwards, in its own
  // colour, PLATE mm thick so it looks meant (the user asked for 4 to 5 mm), and that is the piece glued into the
  // pocket.
  // MAX_W: the widest capital that prints in one piece on the H2D (the user's printer for these, 2026-11-17): turned a
  // quarter on its 350 x 320 mm bed, a capital up to 200 mm tall can be about 316 mm wide
  const MAX_W = 316;
  const POCKET = 1.5, GAP = 0.2, PLATE = 4.5, STEP = 0.2;   // STEP: the bevel's step in print, one 0.2 mm layer
  const JOINED = ["pacifico", "lobster", "kaushan", "satisfy", "yellowtail", "courgette", "script"];   // font keys (code.js) that join up
  // A script name with a space or an icon in it has a gap no script can run across, so it comes on a backing too.
  // A one-word script name has no backing, and any piece of it that doesn't touch the rest (a capital that stops short
  // of the next letter, the dot on an i, an accent) is joined on with a short bridge (join), so it's always one piece.
  const gappy = x => /\s/.test(x) || (typeof Emotes !== "undefined" && Emotes.split(x).some(ch => Emotes.find(ch)));
  const backing = it => { const x = String(it.x || "").trim(); return !!x && (!JOINED.includes(it.f) || gappy(x)); };
  const LIMITS = { ns: [8, 45], px: [-60, 60], py: [-50, 50], a: [-45, 45] };
  const DEFAULTS = { ns: 17, px: 0, py: 0, a: 0 };
  // the capital is a capital letter, a number or &, never in a script or handwritten font, and not in the fonts that look
  // thin, fussy or gimmicky as a big bevelled letter (trimmed 2026-11-17 at the user's call, from a sheet of all of them;
  // they're all still offered for the name)
  const LETTER_SKIP = ["Stanley style", "Tall and clean", "Varsity", "Army stencil", "Rounded", "Bubblegum", "Comic book", "Western", "Old English", "Spooky", "Pixel game", "Space age"];
  const letterFont = f => !!f && f.group !== "Script and handwritten" && !LETTER_SKIP.includes(f.label);
  const clamp = (v, [lo, hi], d) => Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d;
  const firstChar = s => [...String(s || "").trim().toUpperCase()][0] || "";

  // the ink of one character at a font size: how far it reaches left, right, up and down from where it's drawn
  function ink(ch, font, em) {
    const [weight, family] = String(font).includes("|") ? String(font).split("|") : ["", font];
    const g = document.createElement("canvas").getContext("2d");
    g.font = `${weight ? weight + " " : ""}${em}px "${family}"`;
    const m = g.measureText(ch);
    return { css: g.font, l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, up: m.actualBoundingBoxAscent, down: m.actualBoundingBoxDescent };
  }

  // Joins every separate piece of a white-on-black picture into one: the biggest piece is the start, and the nearest
  // loose piece is tied to what's joined so far by a round-ended bar wpx dots wide between their closest points, until
  // none are left. Returns how many bars it drew.
  function join(c, wpx) {
    const w = c.width, h = c.height, g = c.getContext("2d"), A = g.getImageData(0, 0, w, h).data;
    const seen = new Uint8Array(w * h), comps = [], stack = [], on = q => A[q * 4] > 127;
    for (let s = 0; s < w * h; s++) {
      if (seen[s] || !on(s)) continue;
      const edge = []; let n = 0; seen[s] = 1; stack.push(s);
      while (stack.length) {
        const q = stack.pop(), x = q % w, y = (q - x) / w; n++;
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1 || !on(q - 1) || !on(q + 1) || !on(q - w) || !on(q + w)) edge.push(q);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const r = ny * w + nx; if (!seen[r] && on(r)) { seen[r] = 1; stack.push(r); }
        }
      }
      if (n > 6) comps.push({ n, edge });
    }
    if (comps.length < 2) return 0;
    comps.sort((a, b) => b.n - a.n);
    const thinned = (list, most) => { const step = Math.max(1, Math.ceil(list.length / most)); return list.filter((_, i) => i % step === 0); };
    let done = comps[0].edge.slice(); const rest = comps.slice(1).map(c => thinned(c.edge, 500)); let bars = 0;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = "#fff"; g.lineWidth = wpx; g.lineCap = "round";
    while (rest.length) {
      const from = thinned(done, 3000); let best = null;
      rest.forEach((edge, k) => { for (const a of edge) { const ax = a % w, ay = (a - ax) / w; for (const b of from) { const bx = b % w, by = (b - bx) / w, d = (ax - bx) ** 2 + (ay - by) ** 2; if (!best || d < best.d) best = { d, k, ax, ay, bx, by }; } } });
      const len = Math.sqrt(best.d) || 1, ux = (best.bx - best.ax) / len, uy = (best.by - best.ay) / len, in_ = wpx * 0.6;   // run a little way into both pieces
      g.beginPath(); g.moveTo(best.ax - ux * in_, best.ay - uy * in_); g.lineTo(best.bx + ux * in_, best.by + uy * in_); g.stroke(); bars++;
      done = done.concat(rest[best.k]); rest.splice(best.k, 1);
    }
    g.restore();
    return bars;
  }

  // a blank picture the same size as another (black, drawn in dots, not mm)
  const blank = src => { const c = document.createElement("canvas"); c.width = src.width; c.height = src.height; const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); return c; };
  // How far each dot is from the picture's edge, in dots (Felzenszwalb's exact distance transform): for white dots the
  // distance to the nearest black one (inside = true), or for black dots to the nearest white one.
  function distances(pic, inside) {
    const w = pic.width, h = pic.height, A = pic.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data, BIG = 1e20, n = Math.max(w, h);
    const D = new Float64Array(w * h);
    for (let i = 0; i < w * h; i++) D[i] = (A[i * 4] > 127) === inside ? BIG : 0;
    const f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    const line = len => {
      let k = 0; v[0] = 0; z[0] = -BIG; z[1] = BIG;
      for (let q = 1; q < len; q++) {
        let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
        while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); }
        k++; v[k] = q; z[k] = s; z[k + 1] = BIG;
      }
      k = 0;
      for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[v[k]]; }
    };
    for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = D[y * w + x]; line(h); for (let y = 0; y < h; y++) D[y * w + x] = d[y]; }
    for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = D[y * w + x]; line(w); for (let x = 0; x < w; x++) D[y * w + x] = Math.sqrt(d[x]) - 0.5; }   // to the edge itself, half a dot past the dot centre
    return D;
  }
  // a picture from a distance map: white where keep(distance) is above 0, with a soft edge so outlines land between dots
  function fromDistances(src, D, keep) {
    const c = blank(src), g = c.getContext("2d"), img = g.createImageData(c.width, c.height), o = img.data;
    for (let i = 0; i < D.length; i++) { const v = Math.max(0, Math.min(1, keep(D[i]) + 0.5)) * 255; o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = v; o[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0); return c;
  }
  // a white-on-black picture grown outwards, or made smaller all round, by exactly rPx dots
  const grown = (src, rPx) => fromDistances(src, distances(src, false), e => rPx - e);
  const shrink = (src, rPx, D) => fromDistances(src, D || distances(src, true), e => e <= -0.5 ? -1 : e - rPx);
  const both = (a, b) => { const c = blank(a), g = c.getContext("2d"); g.drawImage(a, 0, 0); g.globalCompositeOperation = "multiply"; g.drawImage(b, 0, 0); return c; };

  // the separate pieces of a white-on-black picture: for each, how many dots it has and how many sit on the other picture
  function pieces(pic, under) {
    const w = pic.width, h = pic.height, A = pic.getContext("2d").getImageData(0, 0, w, h).data, B = under.getContext("2d").getImageData(0, 0, w, h).data;
    const seen = new Uint8Array(w * h), out = [], stack = [];
    for (let s = 0; s < w * h; s++) {
      if (seen[s] || A[s * 4] <= 127) continue;
      let all = 0, over = 0; seen[s] = 1; stack.push(s);
      while (stack.length) {
        const p = stack.pop(), x = p % w, y = (p - x) / w; all++; if (B[p * 4] > 127) over++;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const q = ny * w + nx; if (!seen[q] && A[q * 4] > 127) { seen[q] = 1; stack.push(q); }
        }
      }
      if (all > 6) out.push({ all, over });
    }
    return out;
  }

  // d: { L: the capital, lfont, x: the name, font (engine font strings, e.g. "400|Pacifico"), z: S | M | L,
  //      ns: name height as % of the capital's height, px / py: name's middle, % of the capital's width / height from
  //      its middle (right and up are +), a: tilt in degrees (anticlockwise +), plate: true = on a backing (see backing()) }
  // returns { back, front, plate (canvases; plate = the backing, or null), cell, cx, cy (the capital's middle in the
  //      picture), w, h (the capital, mm), on, warn }
  function layout(d, cell) {
    const H = SIZES[d.z] || SIZES.M, ch = firstChar(d.L) || "A", warn = [];
    // the capital, sized so its ink is exactly H tall whatever the font
    const probe = ink(ch, d.lfont, 100), tall = (probe.up + probe.down) || 72;
    const big = ink(ch, d.lfont, 100 * H / tall), w = (big.l + big.r) || H * 0.6;
    // the name
    const text = String(d.x || "").trim(), cap = H * d.ns / 100, em = cap / 0.72, gap = 0, margin = Math.max(1.6, cap * 0.16);
    const tw = text ? Engine.drawText(document.createElement("canvas").getContext("2d"), text, d.font, em, gap, 0, 0, true) : 0;
    const nx = w * d.px / 100, ny = -H * d.py / 100, reach = text ? Math.hypot(tw, em * 1.7) / 2 + margin : 0;   // from the capital's middle
    // the picture holds the capital and the name wherever it's been moved to
    const pad = 2, x0 = Math.min(-w / 2, nx - reach) - pad, x1 = Math.max(w / 2, nx + reach) + pad, y0 = Math.min(-H / 2, ny - reach) - pad, y1 = Math.max(H / 2, ny + reach) + pad;
    const W = x1 - x0, Hh = y1 - y0, cx = -x0, cy = -y0;
    const back = Tags.canvasMm(W, Hh, cell), front = Tags.canvasMm(W, Hh, cell);
    back.g.font = big.css; back.g.textBaseline = "alphabetic";
    back.g.fillText(ch, cx - w / 2 + big.l, cy - H / 2 + big.up);
    let on = 1, plate = null;
    if (text) {
      const turned = draw => { front.g.save(); front.g.translate(cx + nx, cy + ny); front.g.rotate(-d.a * Math.PI / 180); draw(front.g); front.g.restore(); };
      turned(g => Engine.drawText(g, text, d.font, em, gap, 0, 0));
      if (!d.plate) join(front.c, Math.max(1.4, cap * 0.1) / cell);   // no backing: it must be one piece by itself
      // how much of the name sits on the capital, and whether any separate piece of it would float
      const list = pieces(front.c, back.c), all = list.reduce((s, p) => s + p.all, 0);
      on = all ? list.reduce((s, p) => s + p.over, 0) / all : 1;
      if (d.plate) {
        // the backing: the name grown outwards, with a spine along its middle so spaces never leave a gap
        const p = Tags.canvasMm(W, Hh, cell);
        Tags.grow(front.c, p.c, margin / cell);
        p.g.save(); p.g.translate(cx + nx, cy + ny); p.g.rotate(-d.a * Math.PI / 180); p.g.fillRect(-tw / 2, -cap * 0.22, tw, cap * 0.44); p.g.restore();
        plate = p.c;
      }
      if (on < 0.35) warn.push("Most of the name is hanging off the letter. Move it back on so it holds together.");
      if (cap < 9) warn.push("The name is very small at this size. Make it bigger, or pick a larger letter.");
    }
    // wide letters at the bigger sizes can outgrow the print bed (an M at 200 mm is about 285 mm wide)
    if (w > MAX_W) warn.unshift(`At ${H / 10} cm tall this letter is ${Math.round(w)} mm wide, too wide to print in one piece. Pick a smaller size.`);
    return { back: back.c, front: text ? front.c : null, plate, cell, cx, cy, w, h: H, on, warn };
  }

  // The capital as a closed part with a 45° bevel of c mm round its front edge: the letter's shape up to depth - c, then a
  // stack of thin steps, each the outline moved in by exactly as much as the bevel at that height (from a distance map,
  // so sharp corners and thin strokes can't fold over themselves). With 0.2 mm steps, one per printed layer, it prints
  // exactly as a smooth 45° bevel would; the preview uses a few bigger ones. One part made of stacked closed shells.
  function chamferMesh(canvas, cell, toXY, depth, c, step) {
    const n = Math.max(1, Math.round(c / step)), h = c / n;
    const base = Tags.flatMesh(canvas, cell, toXY, 0, depth - c);
    if (!base) return null;
    const D = distances(canvas, true), shells = [base];
    for (let i = 0; i < n; i++) {
      const m = Tags.flatMesh(shrink(canvas, (i + 0.5) * h / cell, D), cell, toXY, depth - c + i * h, depth - c + (i + 1) * h);
      if (m) shells.push(m);
    }
    const verts = [], tris = [];
    for (const m of shells) { const at = verts.length / 3; for (const v of m.verts) verts.push(v); for (const t of m.tris) tris.push(t + at); }
    return { verts, tris };
  }

  // The bevel for the PREVIEW only: a smooth 45° slope instead of steps (on screen each step shaded light then dark, which
  // read as a bad gradient; 2026-11-17). The outline is traced at a few depths into the bevel, and each pair of neighbouring
  // traces is joined by a strip of triangles, so the shading flows. Not a closed part: the print uses chamferMesh.
  function smoothBevel(canvas, cell, toXY, depth, c, levels) {
    const base = Tags.flatMesh(canvas, cell, toXY, 0, depth - c);
    if (!base) return null;
    const D = distances(canvas, true), rings = [];
    for (let k = 0; k <= levels; k++) {
      const pic = shrink(canvas, k * c / levels / cell, D), z = depth - c + k * c / levels;
      rings.push(Tags.contours(pic, cell).map(l => Tags.thin(l, cell * 0.3)).filter(l => l.length >= 3 && Math.abs(Tags.area2(l)) > 0.2).map(l => ({ l, z, a: Tags.area2(l) })));
    }
    const verts = [...base.verts], tris = [...base.tris];
    const put = (p, z) => { const [x, y] = toXY(p[0], p[1]); verts.push(x, y, z); return verts.length / 3 - 1; };
    const near = (a, list) => { let best = 0, d = Infinity; list.forEach((q, i) => { const e = (q[0] - a[0]) ** 2 + (q[1] - a[1]) ** 2; if (e < d) { d = e; best = i; } }); return { i: best, d }; };
    for (let k = 0; k < levels; k++) {
      for (const B of rings[k + 1]) {
        // the trace below this one that it came from: same way round, closest to it
        const cand = rings[k].filter(A => Math.sign(A.a) === Math.sign(B.a)).map(A => ({ A, d: near(B.l[0], A.l).d })).sort((p, q) => p.d - q.d)[0];
        if (!cand || cand.d > (4 * c / levels) ** 2 * 4) continue;
        const A = cand.A.l, j0 = near(A[0], B.l).i, b = [...B.l.slice(j0), ...B.l.slice(0, j0)];
        const ia = A.map(p => put(p, cand.A.z)), ib = b.map(p => put(p, B.z));
        // walk both traces together, each time taking the shorter of the two possible diagonals, so every triangle stays
        // small and local (matching by share of the length drifted at corners and left long thin triangles that streaked)
        const d2 = (p, q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2, na = A.length, nb = b.length;
        let i = 0, j = 0;
        while (i < na || j < nb) {
          const stepA = i < na && (j >= nb || d2(A[(i + 1) % na], b[j % nb]) <= d2(A[i % na], b[(j + 1) % nb]));
          if (stepA) { tris.push(ia[i % na], ia[(i + 1) % na], ib[j % nb]); i++; }
          else { tris.push(ia[i % na], ib[(j + 1) % nb], ib[j % nb]); j++; }
        }
      }
    }
    // the flat face, inside the bevel, a hair above the strips' last trace so the two never share points (the 3D view
    // blends the shading of parts that share points, which streaked the flat face where a strip lay almost flat)
    const face = Tags.flatMesh(shrink(canvas, c / cell, D), cell, toXY, depth - 0.01, depth + 0.01);
    if (face) { const at = verts.length / 3; verts.push(...face.verts); for (const t of face.tris) tris.push(t + at); }
    return { verts, tris };
  }

  // the parts as meshes lying flat, the capital's middle on (0, 0): the bevelled capital from 0 up to its thickness,
  // then the backing (if there is one) and the name on top of it, sunk POCKET deep into the face as they'll be glued
  function parts(d, cell) {
    const H = SIZES[d.z] || SIZES.M;
    cell = cell || H / 420;
    const L = layout(d, cell), depth = H * DEPTH;
    const toXY = c => (u, v) => [u - L.cx, v - (c.height * cell - L.cy)];
    const back = smoothBevel(L.back, cell, toXY(L.back), depth, H * CHAMFER, 8) || Tags.flatMesh(L.back, cell, toXY(L.back), 0, depth);
    // the glued piece starts at the pocket's floor, so where it hangs off the letter you see it go into the face
    const floor = depth - POCKET, plateTop = depth + (L.plate ? PLATE : 0);
    const plate = L.plate ? Tags.flatMesh(L.plate, cell, toXY(L.plate), floor, plateTop) : null;
    const nameTop = plateTop + H * (L.plate ? ONPLATE : RAISE);
    const front = L.front ? Tags.flatMesh(L.front, cell, toXY(L.front), L.plate ? plateTop : floor, nameTop) : null;
    return { back, front, plate, w: L.w, h: L.h, depth, on: L.on, warn: L.warn };
  }

  // What gets printed (Initials Studio, 2026-11-17), each lying on its back with the face people see on top:
  //  - letter: the bevelled capital, plus pocket: the hollow the name glues into, as a shape for the slicer to cut away
  //    (a negative part), POCKET deep, GAP bigger all round than what sits in it, and only where that's on the capital
  //  - piece: the name as its own print. With a backing: the backing POCKET + PLATE thick and the letters on top of it in
  //    their own colour (one two-colour print). Without: the name alone, POCKET + its stand-off thick.
  // All centred on the capital's middle, so the piece sits right over its pocket. cell: mm per dot of the pictures.
  function printParts(d, cell) {
    const H = SIZES[d.z] || SIZES.M;
    cell = cell || H / 1000;
    const L = layout(d, cell), depth = H * DEPTH;
    const toXY = c => (u, v) => [u - L.cx, v - (c.height * cell - L.cy)];
    const letter = chamferMesh(L.back, cell, toXY(L.back), depth, H * CHAMFER, STEP) || Tags.flatMesh(L.back, cell, toXY(L.back), 0, depth);
    const sits = L.plate || L.front;
    let pocket = null;
    if (sits) {
      // past the capital's outline by a millimetre, so the cut runs cleanly out through the bevel where the name crosses it
      const hole = both(grown(sits, GAP / cell), grown(L.back, 1 / cell));
      pocket = Tags.flatMesh(hole, cell, toXY(hole), depth - POCKET, depth + 1);
    }
    const piece = [];
    if (L.plate) {
      const top = POCKET + PLATE;
      piece.push({ part: "backing", colour: "bc", mesh: Tags.flatMesh(L.plate, cell, toXY(L.plate), 0, top) });
      piece.push({ part: "name", colour: "k", mesh: Tags.flatMesh(L.front, cell, toXY(L.front), top, top + H * ONPLATE) });
    } else if (L.front) piece.push({ part: "name", colour: "k", mesh: Tags.flatMesh(L.front, cell, toXY(L.front), 0, POCKET + H * RAISE) });
    const closed = [letter, pocket, ...piece.map(p => p.mesh)].every(m => !m || !m.tris || Tags.isClosed(m.tris));
    return { letter, pocket, piece: piece.filter(p => p.mesh), depth, w: L.w, h: L.h, warn: L.warn, closed };
  }

  // the outline of a mesh lying flat: [x0, y0, x1, y1] and its height
  const bounds = m => { const v = m.verts; let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < v.length; i += 3) { x0 = Math.min(x0, v[i]); x1 = Math.max(x1, v[i]); y0 = Math.min(y0, v[i + 1]); y1 = Math.max(y1, v[i + 1]); z0 = Math.min(z0, v[i + 2]); z1 = Math.max(z1, v[i + 2]); }
    return { x0, y0, z0, x1, y1, z1 }; };

  // ---- design codes: "RTI1-" + the design as compact JSON, squeezed and written in URL-safe letters ----
  // { n: order name, i: [ { L: capital, lf: its font key, lc: its colour, x: name, f: name font key, k: name colour,
  //   bc: backing colour (only when backing() says there is one), z: size, ns, px, py, a (left out when they're the usual values) } ] }
  const PREFIX = "RTI1-";
  const b64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64 = s => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
  async function pipe(bytes, stream) { const w = stream.writable.getWriter(); w.write(bytes); w.close(); return new Uint8Array(await new Response(stream.readable).arrayBuffer()); }
  const clean = (it, fonts) => {
    const o = { L: firstChar(it.L) || "A", lf: letterFont(fonts[it.lf]) ? it.lf : "alfa", lc: String(it.lc || ""), x: String(it.x || "").trim().slice(0, 30), f: fonts[it.f] ? it.f : "pacifico", k: String(it.k || ""),
      bc: String(it.bc || ""), z: SIZES[it.z] ? it.z : "M" };
    for (const key of Object.keys(DEFAULTS)) o[key] = Math.round(clamp(it[key] ?? DEFAULTS[key], LIMITS[key], DEFAULTS[key]));
    return o;
  };
  async function encode(design, fonts) {
    const slim = {}, name = String(design.n || "").trim().slice(0, 40);
    if (name) slim.n = name;
    slim.i = design.i.map(it => { const o = clean(it, fonts); for (const key of Object.keys(DEFAULTS)) if (o[key] === DEFAULTS[key]) delete o[key]; if (!backing(o)) delete o.bc; return o; });
    return PREFIX + b64(await pipe(new TextEncoder().encode(JSON.stringify(slim)), new CompressionStream("deflate-raw")));
  }
  async function decode(text, fonts) {
    const m = String(text || "").match(/RTI(\d+)-([A-Za-z0-9_-]+)/);
    if (!m) throw new Error("there's no initials code in that (it starts with RTI1-)");
    if (m[1] !== "1") throw new Error(`that's a newer kind of code (RTI${m[1]})`);
    let json;
    try { json = JSON.parse(new TextDecoder().decode(await pipe(unb64(m[2]), new DecompressionStream("deflate-raw")))); }
    catch { throw new Error("the code is incomplete or mistyped (copy the whole thing)"); }
    if (!json || !Array.isArray(json.i) || !json.i.length) throw new Error("the code has no letters in it");
    return { code: PREFIX + m[2], n: String(json.n || "").slice(0, 40), i: json.i.map(it => clean(it, fonts)) };
  }

  return { SIZES, DEPTH, CHAMFER, POCKET, GAP, PLATE, RAISE, ONPLATE, JOINED, backing, printParts, bounds, LIMITS, DEFAULTS, letterFont, firstChar, layout, parts, PREFIX, clean, encode, decode };
})();
