// RT3D made-to-size hardware (2026-11-22): parametric parts drawn from the customer's own measurements.
//  - Vent grilles: Frank's PETG push-in grille (modelled on the Häfele recess grille, 280 x 130 cut-out, printed clean
//    2026-10-28) grown into a range: rectangle or round, push-in barbed legs or screw-on, and four patterns (slots,
//    honeycomb, fine mesh, louvre blades).
//  - Cable pass-throughs: round, square or rectangle. A PETG frame (front lip + sleeve through the panel) holds a TPU
//    insert cut into "pizza slices", so cables push through and the flaps close round them against dust and bugs
//    (a window panel, a desk, a cabinet back). Thin panels (a window insert, acrylic) get a back clamp ring.
// Everything is built from rounded-rectangle outlines (a circle is a rounded square), so one set of code does every
// shape and every size, and the meshes are closed solids that go straight to the slicer.
// Coordinates: mm, the visible face on z = 0, the part going +z into the wall. That is also the print orientation for
// the grille and the frame (face down on the bed, no supports). Loaded by the shop designer (designer.js) and the print
// file page (maker.html), so the preview, the price, the code and the print files always agree.
"use strict";

const Hardware = (() => {
  const ear = typeof earcut === "function" ? earcut : (typeof require === "function" ? require("./earcut.js") : null);

  // ---------------- materials, colours, prices ----------------
  // Colours on offer (name, hex). Pongo's guess at the stock: check against the real spools before going live.
  const PETG = [["White", "#eceeed"], ["Black", "#1d1e20"], ["Grey", "#8b9097"], ["Beige", "#d9cdb4"]];
  const TPU = [["Black", "#1c1c1e"], ["Grey", "#8b9097"], ["Lumi White", "#eef1ec"], ["Blue", "#1f5fd1"], ["Trans Blue", "#1e78dc", 1], ["Green", "#2c9a55"], ["Yellow", "#f3c623"], ["Orange", "#f0781e"], ["Pink", "#f28ad6"], ["Peach", "#f5c49c"], ["Trans Red", "#d6303a", 1], ["Purple", "#6b3fc4", 1], ["Translucent", "#dfe7ea", 1], ["Red", "#d42a1e"], ["Sky Blue", "#6fc6dd"], ["Sage Green", "#6f9e7c"], ["Watermelon", "#f0626e"], ["Apple Green", "#8fd65a"], ["Coral", "#f4765f"], ["Gold", "#c9a14a"], ["Digital Blue", "#0099e6"], ["Hot Pink", "#ee2f93"], ["Silver", "#b9bec4"], ["Violet", "#8a2fb8"]];
  const H2D_MAX = 310;               // the biggest grille face that fits the H2D bed (mm)
  // Rough prices (AUD incl. GST), researched 2026-11-22: shop-bought plastic grilles are $3-$25 in stock sizes
  // (Bunnings 150 mm grilles $19.88-$24.96, Häfele cabinet grilles $2.62-$18.94); made-to-measure grilles are metal,
  // $50-$160+. Desk grommets $2.50-$12.95 (Jaycar 60 mm $12.95), a brush cable plate $13.44 (Bunnings DETA), sealing
  // pass-throughs $30-$70. Ours sit above stock plastic (made to the exact hole, any colour) and well under custom metal.
  const PRICES = {
    grille: [{ id: "S", upTo: 160 * 160, p: 14.45, say: "up to about 160 × 160" }, { id: "M", upTo: 230 * 230, p: 20.95, say: "up to about 230 × 230" }, { id: "L", upTo: H2D_MAX * H2D_MAX, p: 26.95, say: "up to 310 × 310" }],
    // 2026-12-07, the user's "take all the extra charges off for variations": mesh and louvre cost the same as slots (they
    // were mesh +3, louvre +8; louvres are 8 mm deep, about twice the plastic and time)
    grilleExtra: { louvre: 0, mesh: 0 },
    // XXL grilles in pieces (2026-12-01). How these were worked out is in hardware/PRICING-NOTES.md, which is never published:
    // this file is public, so keep costs and profit out of it.
    xxl: [{ id: "XL", upTo: 400 * 400, p: 41.95, say: "up to about 400 × 400" }, { id: "XXL", upTo: 504 * 504, p: 60.95, say: "up to about 500 × 500" }, { id: "XXXL", upTo: 590 * 590, p: 91.95, say: "up to 590 × 590" }],
    pass: [{ id: "S", upTo: 60, p: 11.95 }, { id: "M", upTo: 100, p: 14.95 }, { id: "L", upTo: 160, p: 20.95 }, { id: "XL", upTo: 250, p: 26.95 }],
    passExtra: { double: 0, ring: 0 },              // were two layers +3, clamp ring +2 (free since 2026-12-07)
  };

  // ---------------- outlines ----------------
  // A rounded rectangle centred on 0, counter-clockwise, `seg` steps per corner. Straight sides of zero length (a
  // circle, a stadium) are skipped the same way at every offset, so an outline and its offsets have the same number of
  // points, which lets the walls loft from one to the next.
  function rr(w, h, r, seg) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    const sx = Math.max(0, w / 2 - r), sy = Math.max(0, h / 2 - r), cx = [sx, -sx, -sx, sx], cy = [sy, sy, -sy, -sy], pts = [];
    for (let k = 0; k < 4; k++) for (let i = 0; i <= seg; i++) {
      if (i === 0 && (k % 2 === 0 ? sy : sx) < 1e-6) continue;
      const a = (k + i / seg) * Math.PI / 2;
      pts.push([cx[k] + r * Math.cos(a), cy[k] + r * Math.sin(a)]);
    }
    return pts;
  }
  const outline = (w, h, r, seg) => ({ w, h, r, seg, at: d => rr(w + 2 * d, h + 2 * d, r + d, seg) });
  const shift = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
  const circle = (d, seg = 6) => rr(d, d, d / 2, seg);

  // ---------------- meshes: { verts: [x,y,z,...], tris: [i,j,k,...] } ----------------
  const newMesh = () => ({ verts: [], tris: [] });
  function ring(m, pts, z, tf) {
    const base = m.verts.length / 3;
    for (const [x, y] of pts) { const p = tf ? tf(x, y, z) : [x, y, z]; m.verts.push(p[0], p[1], p[2]); }
    return pts.map((_, i) => base + i);
  }
  // a flat cap over an outline with holes, facing up (+z) or down
  function cap(m, outer, oi, holes, up) {
    const flat = [], idx = [], at = [];
    outer.forEach((p, i) => { flat.push(p[0], p[1]); idx.push(oi[i]); });
    for (const h of holes) { at.push(idx.length); h.pts.forEach((p, i) => { flat.push(p[0], p[1]); idx.push(h.idx[i]); }); }
    const t = ear(flat, at.length ? at : null);
    for (let i = 0; i < t.length; i += 3) {
      const a = t[i], b = t[i + 1], c = t[i + 2];
      const ar = (flat[2 * b] - flat[2 * a]) * (flat[2 * c + 1] - flat[2 * a + 1]) - (flat[2 * c] - flat[2 * a]) * (flat[2 * b + 1] - flat[2 * a + 1]);
      if ((ar >= 0) === up) m.tris.push(idx[a], idx[b], idx[c]); else m.tris.push(idx[a], idx[c], idx[b]);
    }
  }
  // the wall between two levels of a counter-clockwise outline; `inward` for a hole's wall
  function wall(m, lo, hi, inward) {
    const n = lo.length;
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n, a = lo[j], b = lo[k], A = hi[j], B = hi[k];
      if (inward) m.tris.push(a, B, b, a, A, B); else m.tris.push(a, b, B, a, B, A);
    }
  }
  // A solid through stacked levels: [{ z, outer, holes: [pts...] }], bottom up; every level has the same point counts.
  // tf maps (x, y, z) to the model (must not mirror), for parts built on their side.
  function slab(m, levels, tf) {
    const L = levels.map(l => ({ o: ring(m, l.outer, l.z, tf), h: l.holes.map(p => ring(m, p, l.z, tf)) }));
    for (let i = 0; i + 1 < L.length; i++) { wall(m, L[i].o, L[i + 1].o, false); L[i].h.forEach((h, k) => wall(m, h, L[i + 1].h[k], true)); }
    const f = levels[0], t = levels[levels.length - 1], lf = L[0], lt = L[L.length - 1];
    cap(m, f.outer, lf.o, f.holes.map((p, k) => ({ pts: p, idx: lf.h[k] })), false);
    cap(m, t.outer, lt.o, t.holes.map((p, k) => ({ pts: p, idx: lt.h[k] })), true);
    return m;
  }
  const flatSlab = (m, outer, holes, z0, z1, tf) => slab(m, [{ z: z0, outer, holes }, { z: z1, outer, holes }], tf);
  // A tube round `base`: outer and inner profiles [[z, offset], ...] from the same bottom z to the same top z. A step
  // (two points at one z) makes a flat shoulder, so a lip, a sleeve, barbs and a ledge are all one closed solid.
  function tube(m, base, outer, inner) {
    const O = outer.map(([z, d]) => { const p = base.at(d); return { p, i: ring(m, p, z) }; });
    const I = inner.map(([z, d]) => { const p = base.at(d); return { p, i: ring(m, p, z) }; });
    for (let k = 0; k + 1 < O.length; k++) wall(m, O[k].i, O[k + 1].i, false);
    for (let k = 0; k + 1 < I.length; k++) wall(m, I[k].i, I[k + 1].i, true);
    cap(m, O[0].p, O[0].i, [{ pts: I[0].p, idx: I[0].i }], false);
    const o = O[O.length - 1], n = I[I.length - 1];
    cap(m, o.p, o.i, [{ pts: n.p, idx: n.i }], true);
    return m;
  }
  const box = (m, x0, x1, y0, y1, z0, z1) => flatSlab(m, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [], z0, z1);
  const SIDEWAYS = (a, b, c) => [c, a, b];          // build in (y, z), extrude along x
  function merge(...ms) {
    const o = newMesh();
    for (const m of ms) { if (!m) continue; const b = o.verts.length / 3; o.verts.push(...m.verts); for (const t of m.tris) o.tris.push(t + b); }
    return o;
  }
  function moved(m, dx, dy, dz) { const v = m.verts.slice(); for (let i = 0; i < v.length; i += 3) { v[i] += dx; v[i + 1] += dy; v[i + 2] += dz; } return { verts: v, tris: m.tris }; }
  function bounds(m) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < m.verts.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], m.verts[i + k]); hi[k] = Math.max(hi[k], m.verts[i + k]); }
    return { lo, hi, size: hi.map((h, k) => h - lo[k]) };
  }
  const onBed = m => { const b = bounds(m); return moved(m, -(b.lo[0] + b.hi[0]) / 2, -(b.lo[1] + b.hi[1]) / 2, -b.lo[2]); };
  function volume(m) {
    let v = 0; const V = m.verts, T = m.tris;
    for (let i = 0; i < T.length; i += 3) {
      const a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3;
      v += V[a] * (V[b + 1] * V[c + 2] - V[b + 2] * V[c + 1]) - V[a + 1] * (V[b] * V[c + 2] - V[b + 2] * V[c]) + V[a + 2] * (V[b] * V[c + 1] - V[b + 1] * V[c]);
    }
    return v / 6;
  }

  // ---------------- shared bits ----------------
  // Push-in barbs along a leg or sleeve from z0 to z1, as an outward offset (mm): 45° backs facing the panel's face so
  // they bite when pulled, 1.4 mm lead-in ramps toward the tip, a chamfer on the tip. Frank's grille numbers: 0.5 mm
  // barbs on a face 0.25 mm inside the hole = 0.25 mm grip a side.
  function barbs(z0, z1, top = -0.8) {
    const p = [[z0, 0]]; let z = z0 + 1;
    while (z + 1.9 <= z1 - 1.5) { p.push([z, 0], [z + 0.5, 0.5], [z + 1.9, 0]); z += 2.2; }
    p.push([z1 - 0.8, 0], [z1, top]);
    return p.filter((q, i) => i === 0 || q[0] !== p[i - 1][0] || q[1] !== p[i - 1][1]);
  }
  const CHAMFER = 0.8, FACE = 3, LOUVRE_D = 8, CLEAR = 0.25, LEG_T = 2.4;

  // where the pattern goes: a rectangle { w, h } or a circle { d }, centred on 0
  const inside = (reg, x, y) => reg.d ? Math.hypot(x, y) <= reg.d / 2 : Math.abs(x) <= reg.w / 2 && Math.abs(y) <= reg.h / 2;
  // rows of rounded slots, split into lengths of about 30 mm so the bars stay stiff
  function slots(reg, sw = 4.5, bar = 3.6, maxLen = 30, gap = 4) {
    const H = reg.d || reg.h, n = Math.max(1, Math.floor((H + bar) / (sw + bar))), y0 = -(n * sw + (n - 1) * bar) / 2 + sw / 2, out = [];
    for (let r = 0; r < n; r++) {
      const y = y0 + r * (sw + bar);
      let half = reg.w / 2;
      if (reg.d) { const e = reg.d / 2, q = Math.abs(y) + sw / 2; if (q >= e) continue; half = Math.sqrt(e * e - q * q) - 0.5; }
      const span = 2 * half, k = Math.max(1, Math.round((span + gap) / (maxLen + gap))), len = (span - (k - 1) * gap) / k;
      if (len < sw * 1.6) continue;
      for (let j = 0; j < k; j++) out.push(shift(rr(len, sw, sw / 2, 5), -half + len / 2 + j * (len + gap), y));
    }
    return out;
  }
  // honeycomb: hexagons `af` across the flats with `wall` between them, only whole ones
  function hexes(reg, af = 8, wl = 2.2) {
    const px = af + wl, py = px * Math.sqrt(3) / 2, R = af / Math.sqrt(3), H = reg.d || reg.h, W = reg.d || reg.w, out = [];
    const ny = Math.ceil(H / py) + 2, nx = Math.ceil(W / px) + 2;
    for (let j = -ny; j <= ny; j++) for (let i = -nx; i <= nx; i++) {
      const cx = i * px + (j & 1 ? px / 2 : 0), cy = j * py;
      const pts = []; for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
      if (pts.every(([x, y]) => inside(reg, x, y))) out.push(pts);
    }
    return out;
  }
  // fine mesh: crossing bars (they overlap each other and the frame by a little; the slicer joins them)
  function meshBars(m, reg, z1, hole = 1.6, bar = 1.0) {
    const p = hole + bar, W = reg.d || reg.w, H = reg.d || reg.h;
    const nx = Math.floor((W - bar) / p), ny = Math.floor((H - bar) / p);
    const ox = -(nx * p) / 2, oy = -(ny * p) / 2, half = (c, alongY) => reg.d ? Math.sqrt(Math.max(0, (reg.d / 2) ** 2 - c * c)) + 0.6 : (alongY ? H : W) / 2 + 0.6;
    for (let i = 0; i <= nx; i++) { const x = ox + i * p, e = half(Math.abs(x) + bar, true); if (e > 1) box(m, x - bar / 2, x + bar / 2, -e, e, 0, z1); }
    for (let j = 0; j <= ny; j++) { const y = oy + j * p, e = half(Math.abs(y) + bar, false); if (e > 1) box(m, -e, e, y - bar / 2, y + bar / 2, 0, z1); }
  }
  // louvre blades at 45°, `pitch` apart so you can't see straight through; built sideways and run across the opening
  function louvres(m, reg, d, pitch = 6, t = 1.7) {
    const tb = t * Math.SQRT2;
    for (let y0 = -reg.h / 2 - d; y0 < reg.h / 2; y0 += pitch) {
      if (y0 + tb + d <= -reg.h / 2 || y0 >= reg.h / 2) continue;
      flatSlab(m, [[y0, 0], [y0 + tb, 0], [y0 + tb + d, d], [y0 + d, d]], [], -reg.w / 2 - 0.6, reg.w / 2 + 0.6, SIDEWAYS);
    }
  }
  // screw holes: Ø4.2 for a 4 mm screw, countersunk Ø8.5 at the face
  const screwHole = (x, y) => [{ r: 4.25 }, { r: 4.25 - CHAMFER }, { r: 2.1 }, { r: 2.1 }].map(q => shift(circle(q.r * 2, 4), x, y));

  // ---------------- vent grilles ----------------
  // g: { k: "grille", sh: "rect"|"round", w, h, d (the cut-out, mm), mt: "push"|"screw", pt: "slots"|"hex"|"mesh"|"louvre",
  //      pn (panel thickness for push-in legs), c (PETG colour) }
  const GRILLE = {
    shapes: { rect: "Rectangle", round: "Round" },
    mounts: { push: "Push-in", screw: "Screw-on" },
    patterns: { slots: "Slots", hex: "Honeycomb", mesh: "Fine mesh", louvre: "Louvre" },
    hints: {
      slots: "Rows of rounded slots, like the cabinet grilles in the shops. The most air for the plastic.",
      hex: "A honeycomb of hexagons. Looks smart on a TV unit or a shoe cabinet.",
      mesh: "A fine 1.6 mm mesh that keeps out flies, wasps and leaves. Not fine enough for mosquitoes.",
      louvre: "Angled blades, so you can't see straight through. Thicker (8 mm), for doors and walls.",
    },
  };
  function grilleSizes(g) {
    const lip = g.mt === "screw" ? 15 : 10;
    const hw = g.sh === "round" ? g.d : g.w, hh = g.sh === "round" ? g.d : g.h;
    return { lip, hw, hh, W: hw + 2 * lip, H: hh + 2 * lip, depth: (g.pt === "louvre" && g.sh !== "round" ? LOUVRE_D : FACE) + (g.mt === "push" ? legLen(g) : 0) };
  }
  const legLen = g => Math.max(8, Math.min(18, (g.pn || 16) - 0.5));
  function grille(g) {
    const s = grilleSizes(g), round = g.sh === "round", louv = g.pt === "louvre" && !round;
    const T = louv ? LOUVRE_D : FACE, m = newMesh();
    const outer = round ? outline(s.W, s.W, s.W / 2, 24) : outline(s.W, s.H, 4, 8);
    // the open area: just inside the hole, clear of the legs (push) or the hole itself (screw)
    const inset = g.mt === "push" ? CLEAR + LEG_T + 1.2 : 2;
    const reg = round ? { d: s.hw - 2 * inset } : { w: s.hw - 2 * inset, h: s.hh - 2 * inset };
    const regPts = round ? circle(reg.d, 24) : rr(reg.w, reg.h, 1.5, 3);
    let holes = [], fill = null;
    if (g.pt === "slots") holes = slots(reg);
    else if (g.pt === "hex") holes = hexes(reg);
    else { holes = [regPts]; fill = g.pt; }
    if (round && g.pt === "louvre") { holes = slots(reg); fill = null; }   // no louvres on a round grille: slots instead
    // screw holes in the border, half way across it: 4 corners (rect) or 4 round a circle, 6 on long grilles
    const screws = [];
    if (g.mt === "screw") {
      const off = s.lip / 2;
      if (round) for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, r = s.hw / 2 + off; screws.push([r * Math.cos(a), r * Math.sin(a)]); }
      else {
        const x = s.W / 2 - off - 2, y = s.H / 2 - off;
        screws.push([x, y], [-x, y], [-x, -y], [x, -y]);
        if (s.W > 220) screws.push([0, y], [0, -y]);
      }
    }
    const sh = screws.map(([x, y]) => screwHole(x, y));
    const zs = g.mt === "screw" ? [0, CHAMFER, 2.15, T] : [0, CHAMFER, T];
    slab(m, zs.map((z, li) => ({
      z, outer: outer.at(li === 0 ? -CHAMFER : 0),
      holes: [...holes, ...sh.map(h => h[g.mt === "screw" ? li : 0])],
    })));
    if (fill === "mesh") meshBars(m, reg, FACE);
    if (fill === "louvre") louvres(m, reg, T);
    // push-in legs: along both long sides (rect), or 4 curved tabs (round), barbed, as long as the panel is thick
    if (g.mt === "push") {
      const L = legLen(g), prof = barbs(T, T + L);
      if (round) {
        const ro = s.hw / 2 - CLEAR, ri = ro - LEG_T, wide = Math.min(Math.PI / 5, 30 / ro), n = 10;
        for (let k = 0; k < 4; k++) {
          const a0 = k * Math.PI / 2 - wide / 2;
          const sector = e => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + wide * i / n; p.push([(ro + e) * Math.cos(a), (ro + e) * Math.sin(a)]); } for (let i = n; i >= 0; i--) { const a = a0 + wide * i / n; p.push([ri * Math.cos(a), ri * Math.sin(a)]); } return p; };
          slab(m, prof.map(([z, e]) => ({ z, outer: sector(e), holes: [] })));
        }
      } else {
        const longX = s.hw >= s.hh, len = (longX ? s.hw : s.hh) * 0.8, yo = (longX ? s.hh : s.hw) / 2 - CLEAR, yi = yo - LEG_T;
        for (const side of [1, -1]) {
          const rect = e => {
            const a = side > 0 ? yi : -(yo + e), b = side > 0 ? yo + e : -yi;
            const p = [[-len / 2, a], [len / 2, a], [len / 2, b], [-len / 2, b]];
            return longX ? p : p.map(([u, v]) => [-v, u]);    // a tall grille: the legs turned a quarter, onto its long sides
          };
          slab(m, prof.map(([z, e]) => ({ z, outer: rect(e), holes: [] })));
        }
      }
    }
    return m;
  }

  // ---------------- XXL grilles, printed in pieces (2026-12-01) ----------------
  // Frank's Vent_Grille_495_4_Piece v2 (exports\Vent_Grille_495_4_Piece, "XXL option - notes for Pongo.md") made
  // parametric: a push-in rectangle whose frame is bigger than one bed (over H2D_MAX) is cut through the middle, into two
  // halves (one side too big) or four quarters (both), each printed face down on its own plate.
  //  - a 20 mm solid bar over every join (BAR each side), with a 0.4 mm V along the face edge that hides the seam
  //  - behind the bar, a rib 8 mm deep (stiffens the join, gives the glue more to hold), with dovetail pockets 6 mm deep
  //    across the join every ~60 mm: a bow-tie key (17 × 12, waist 7, 5.8 thick) glues into each pair, and a 16 mm square
  //    key into the middle where four quarters meet; pockets 0.1 mm bigger a side
  //  - the push-in flange runs right round the hole: on every outer side of every piece, from 0.2 mm off the join to a
  //    12 mm relief at each corner (v2: v1's short tabs left the corners and joins unsupported)
  //  - R6 outer corners; the joins are square
  // XXL grilles are push-in rectangles only (Frank's design); frames up to XXL.MAX (pieces up to 295 mm: the H2D; up to
  // 252 mm, a 504 frame or a 484 hole, they also fit the A1/P2S).
  const XXL = { BAR: 10, RIB: 8, POCKET: 6, KEY_T: 5.8, KEY_L: 17, KEY_W: 12, KEY_WAIST: 7, CENTRE: 16, FIT: 0.1, R: 6, RELIEF: 12, SEAM_V: 0.4, MAX: 590, ONE: 296, PITCH: 60 };
  // ONE: the biggest piece the H2D takes (its bed is 350 wide but a part must stay 50 mm clear of one side: 300, less 4
  // mm room), so a frame over ONE is split, and MAX = 2 × (ONE - 1) (2026-12-01: a 600 frame's 300 mm quarters didn't fit)
  function xxlSplit(g) {
    const s = grilleSizes(g);
    return { s, nx: s.W > XXL.ONE ? 2 : 1, ny: s.H > XXL.ONE ? 2 : 1 };
  }
  const isXXL = g => g.k === "grille" && g.sh !== "round" && g.mt === "push" && (() => { const { nx, ny } = xxlSplit(g); return nx * ny > 1; })();
  // the pieces: [xa, xb] x [ya, yb] in the grille's own frame (centred on 0); L/R/B/T: that edge is a join
  function xxlPieces(g) {
    const { s, nx, ny } = xxlSplit(g), xs = nx > 1 ? [[-s.W / 2, 0], [0, s.W / 2]] : [[-s.W / 2, s.W / 2]], ys = ny > 1 ? [[-s.H / 2, 0], [0, s.H / 2]] : [[-s.H / 2, s.H / 2]];
    const out = [];
    for (const [ya, yb] of ys.slice().reverse()) for (const [xa, xb] of xs) {
      const p = { xa, xb, ya, yb, L: nx > 1 && xa === 0, R: nx > 1 && xb === 0, B: ny > 1 && ya === 0, T: ny > 1 && yb === 0 };
      const v = ny > 1 ? (p.B ? "top" : "bottom") : "", h = nx > 1 ? (p.L ? "right" : "left") : "";
      p.name = nx > 1 && ny > 1 ? `Quarter ${v} ${h}` : `${(v || h)[0].toUpperCase()}${(v || h).slice(1)} half`;
      out.push(p);
    }
    return out;
  }
  // a piece's outline, its outer edges in by eo and its join edges in by es; round corners only between two outer edges
  function xxlOutline(p, eo, es, seg = 6) {
    const x0 = p.xa + (p.L ? es : eo), x1 = p.xb - (p.R ? es : eo), y0 = p.ya + (p.B ? es : eo), y1 = p.yb - (p.T ? es : eo), r = Math.max(0.6, XXL.R - eo), pts = [];
    const corner = (round, cx, cy, sx, sy, a0) => {
      if (!round) { pts.push([cx, cy]); return; }
      for (let i = 0; i <= seg; i++) { const a = a0 + i / seg * Math.PI / 2; pts.push([cx - sx * r + r * Math.cos(a), cy - sy * r + r * Math.sin(a)]); }
    };
    corner(!p.L && !p.B, x0, y0, -1, -1, Math.PI);          // bottom left
    corner(!p.R && !p.B, x1, y0, 1, -1, -Math.PI / 2);       // bottom right
    corner(!p.R && !p.T, x1, y1, 1, 1, 0);                   // top right
    corner(!p.L && !p.T, x0, y1, -1, 1, Math.PI / 2);        // top left
    return pts;
  }
  const ccw = pts => { let a = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]; return a < 0 ? pts.slice().reverse() : pts; };
  const rectPts = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  // where the keys go along one arm of a join (distance from the middle), the same for the pieces on both sides
  function keySpots(a0, a1) {
    const len = a1 - a0, n = Math.max(2, Math.round(len / XXL.PITCH)), lo = a0 + 10, hi = a1 - 10;
    return Array.from({ length: n }, (_, i) => lo + (hi - lo) * i / (n - 1));
  }
  // the arms of every join: { axis: "x" (the join is the line x = 0) | "y", u0, u1 (along it), centre: four quarters meet at 0 }
  function xxlJoins(g) {
    const { s, nx, ny } = xxlSplit(g), out = [], A = d => d / 2 - CLEAR - LEG_T - 1, both = nx > 1 && ny > 1;
    if (nx > 1) { const a = A(s.hh); if (ny > 1) out.push({ axis: "x", u0: 0, u1: a, dir: 1 }, { axis: "x", u0: 0, u1: a, dir: -1 }); else out.push({ axis: "x", u0: -a, u1: a, dir: 1 }); }
    if (ny > 1) { const a = A(s.hw); if (nx > 1) out.push({ axis: "y", u0: 0, u1: a, dir: 1 }, { axis: "y", u0: 0, u1: a, dir: -1 }); else out.push({ axis: "y", u0: -a, u1: a, dir: 1 }); }
    return out.map(j => ({ ...j, centre: both, keys: keySpots(j.u0 === 0 && both ? XXL.CENTRE / 2 : j.u0, j.u1) }));
  }
  // the rib along one join arm, on one piece: (u, v) with v from the join (0) into the piece (BAR); notched for the keys
  function ribPts(j, notched) {
    const w2 = XXL.KEY_WAIST / 2 + XXL.FIT, e2 = XXL.KEY_W / 2 + XXL.FIT, dp = XXL.KEY_L / 2 + XXL.FIT, cs = j.centre && notched ? XXL.CENTRE / 2 + XXL.FIT : 0;
    const pts = [[j.u0 + cs, 0]];
    if (notched) for (const c of j.keys) pts.push([c - w2, 0], [c - e2, dp], [c + e2, dp], [c + w2, 0]);
    pts.push([j.u1, 0], [j.u1, XXL.BAR], [j.u0, XXL.BAR]);
    if (cs) pts.push([j.u0, cs], [j.u0 + cs, cs]);
    return pts;
  }
  function xxlPiece(g, p) {
    const s = grilleSizes(g), louv = g.pt === "louvre", T = louv ? LOUVRE_D : FACE, m = newMesh();
    const inset = CLEAR + LEG_T + 1.2, hx = s.hw / 2 - inset, hy = s.hh / 2 - inset;
    // the open area of this piece: inside the hole, off the bar over each join
    const rx0 = p.L ? XXL.BAR : -hx, rx1 = p.R ? -XXL.BAR : hx, ry0 = p.B ? XXL.BAR : -hy, ry1 = p.T ? -XXL.BAR : hy;
    const reg = { w: rx1 - rx0, h: ry1 - ry0 }, cx = (rx0 + rx1) / 2, cy = (ry0 + ry1) / 2;
    let holes = [], fill = null;
    if (g.pt === "slots") holes = slots(reg).map(h => shift(h, cx, cy));
    else if (g.pt === "hex") holes = hexes(reg).map(h => shift(h, cx, cy));
    else { holes = [shift(rr(reg.w, reg.h, 1.5, 3), cx, cy)]; fill = g.pt; }
    slab(m, [0, CHAMFER, T].map((z, li) => ({ z, outer: xxlOutline(p, li === 0 ? CHAMFER : 0, li === 0 ? XXL.SEAM_V : 0), holes })));
    let extra = null;
    if (fill === "mesh") { extra = newMesh(); meshBars(extra, reg, FACE); extra = moved(extra, cx, cy, 0); }
    if (fill === "louvre") { extra = newMesh(); louvres(extra, reg, T); extra = moved(extra, cx, cy, 0); }
    // the push-in flange on each outer side, from 0.2 mm off a join to RELIEF short of each corner
    const L = legLen(g), prof = barbs(T, T + L), ex = s.hw / 2 - CLEAR, ey = s.hh / 2 - CLEAR;
    const span = (lo, hi, a, b) => [a ? 0.2 : -(lo - XXL.RELIEF), b ? -0.2 : hi - XXL.RELIEF];
    const legs = [];
    if (!p.R) { const [y0, y1] = span(ey, ey, p.B, p.T); legs.push(e => rectPts(ex - LEG_T, ex + e, y0, y1)); }
    if (!p.L) { const [y0, y1] = span(ey, ey, p.B, p.T); legs.push(e => rectPts(-ex - e, -ex + LEG_T, y0, y1)); }
    if (!p.T) { const [x0, x1] = span(ex, ex, p.L, p.R); legs.push(e => rectPts(x0, x1, ey - LEG_T, ey + e)); }
    if (!p.B) { const [x0, x1] = span(ex, ex, p.L, p.R); legs.push(e => rectPts(x0, x1, -ey - e, -ey + LEG_T)); }
    for (const leg of legs) slab(m, prof.map(([z, e]) => ({ z, outer: leg(e), holes: [] })));
    // the rib behind each join edge of this piece, with its key pockets
    for (const j of xxlJoins(g)) {
      const onX = j.axis === "x" && (p.L || p.R), onY = j.axis === "y" && (p.B || p.T);
      if (!onX && !onY) continue;
      // which half of the join this arm is: it must lie along this piece
      const side = j.axis === "x" ? (p.L ? 1 : -1) : (p.B ? 1 : -1);
      if (j.u0 === 0 && j.centre) { const half = j.axis === "x" ? (p.B ? 1 : -1) : (p.L ? 1 : -1); if (half !== j.dir) continue; }
      const map = pts => ccw(pts.map(([u, v]) => j.axis === "x" ? [side * v, j.dir * u] : [j.dir * u, side * v]));
      flatSlab(m, map(ribPts(j, false)), [], T - 0.2, T + XXL.RIB - XXL.POCKET);
      flatSlab(m, map(ribPts(j, true)), [], T + XXL.RIB - XXL.POCKET, T + XXL.RIB);
    }
    return extra ? merge(m, extra) : m;
  }
  // the joining keys: bow-ties for every pocket pair (two spare) and the square centre key, laid out flat for printing;
  // placed: the same keys sitting in their pockets (for the 3D view)
  function xxlKeys(g) {
    const s = grilleSizes(g), T = g.pt === "louvre" ? LOUVRE_D : FACE, z0 = T + XXL.RIB - XXL.POCKET, js = xxlJoins(g);
    const hl = XXL.KEY_L / 2, hw = XXL.KEY_W / 2, ww = XXL.KEY_WAIST / 2;
    const tie = (tf) => flatSlab(newMesh(), ccw([[-hl, -hw], [0, -ww], [hl, -hw], [hl, hw], [0, ww], [-hl, hw]].map(([a, b]) => tf(a, b))), [], 0, XXL.KEY_T);
    const placed = [], flat = [];
    for (const j of js) for (const c of j.keys) {
      const u = j.dir * c;
      placed.push(moved(tie((a, b) => j.axis === "x" ? [a, b] : [b, a]), j.axis === "x" ? 0 : u, j.axis === "x" ? u : 0, z0));
    }
    const centre = js.some(j => j.centre);
    if (centre) placed.push(box(newMesh(), -XXL.CENTRE / 2, XXL.CENTRE / 2, -XXL.CENTRE / 2, XXL.CENTRE / 2, z0, z0 + XXL.KEY_T));
    const n = placed.length - (centre ? 1 : 0) + 2, cols = Math.ceil(Math.sqrt(n * 1.5)), px = XXL.KEY_L + 5, py = XXL.KEY_W + 5;
    for (let i = 0; i < n; i++) flat.push(moved(tie((a, b) => [a, b]), (i % cols) * px, -Math.floor(i / cols) * py, 0));
    if (centre) flat.push(box(newMesh(), cols * px, cols * px + XXL.CENTRE, -XXL.CENTRE, 0, 0, XXL.KEY_T));
    return { placed: merge(...placed), flat: merge(...flat), count: n, centre };
  }

  // ---------------- cable pass-throughs ----------------
  // p: { k: "pass", sh: "round"|"square"|"rect", w, h, d (the hole, mm), pn (panel thickness), fx: "push"|"ring",
  //      n (slices), dl (1 = two flap layers), c (frame PETG), t (flaps TPU) }
  const PASS = {
    shapes: { round: "Round", square: "Square", rect: "Rectangle" },
    fixings: { ring: "Clamp ring", push: "Push-in" },
    slices: [6, 8, 12, 16],
  };
  const P = { lip: 8, flange: 2.4, wall: 2.0, ledge: 2.5, ti: 1.6, slit: 0.6, ringT: 3, fit: 0.1 };
  function passBase(p) {
    const w = p.sh === "round" ? p.d : p.sh === "square" ? p.w : p.w, h = p.sh === "round" ? p.d : p.sh === "square" ? p.w : p.h;
    return p.sh === "round" ? outline(w, w, w / 2, 24) : outline(w, h, Math.min(6, w / 2, h / 2), 8);
  }
  const seatOff = -(CLEAR + P.wall), openOff = -(CLEAR + P.wall + P.ledge);
  function passSizes(p) {
    const b = passBase(p), layers = p.dl ? 2 : 1;
    const need = layers * P.ti + 0.2 + 1.2 + 1;               // the flaps, a gap, the snap bead, a little more
    const sleeve = Math.max(need, (p.pn || 6) + (p.fx === "ring" ? P.ringT : 0));
    return { w: b.w, h: b.h, W: b.w + 2 * P.lip, H: b.h + 2 * P.lip, sleeve, depth: P.flange + sleeve, open: [b.w + 2 * openOff, b.h + 2 * openOff] };
  }
  function passFrame(p) {
    const b = passBase(p), s = passSizes(p), F = P.flange, top = F + s.sleeve, layers = p.dl ? 2 : 1;
    const outer = [[0, P.lip - CHAMFER], [CHAMFER, P.lip], [F, P.lip], [F, -CLEAR]];
    if (p.fx === "push") outer.push(...barbs(F, top, -0.6).slice(1).map(([z, e]) => [z, -CLEAR + e]));
    else outer.push([top - 0.6, -CLEAR], [top, -CLEAR - 0.6]);
    // inside: the opening through the lip, then a ledge the flaps sit on, a snap bead that holds them, the sleeve
    const zb = F + layers * P.ti + 0.2;
    const inner = [[0, openOff], [F, openOff], [F, seatOff], [zb, seatOff], [zb + 0.6, seatOff - 0.6], [zb + 1.2, seatOff], [top, seatOff]];
    return tube(newMesh(), b, outer, inner);
  }
  // the TPU flaps: the seat's outline (0.1 mm bigger, so it grips) with a star of slits from the middle to the
  // opening's edge; turn = half a slice for the second layer, so the slits don't line up
  function star(open, n, g, turn) {
    const hit = (px, py, ux, uy) => {          // first crossing of a ray with the opening's outline
      let best = Infinity;
      for (let i = 0; i < open.length; i++) {
        const [ax, ay] = open[i], [bx, by] = open[(i + 1) % open.length], ex = bx - ax, ey = by - ay, den = ux * ey - uy * ex;
        if (Math.abs(den) < 1e-12) continue;
        const t = ((ax - px) * ey - (ay - py) * ex) / den, s = ((ax - px) * uy - (ay - py) * ux) / den;
        if (t > 0 && s >= 0 && s <= 1) best = Math.min(best, t);
      }
      return [px + ux * best, py + uy * best];
    };
    const pts = [], h = g / 2;
    for (let i = 0; i < n; i++) {
      const a = turn + i * 2 * Math.PI / n, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
      pts.push(hit(-h * nx, -h * ny, ux, uy), hit(h * nx, h * ny, ux, uy));
      // the corner between this slit's left side and the next slit's right side
      const k = h / Math.sin(Math.PI / n), bis = a + Math.PI / n;
      pts.push([k * Math.cos(bis), k * Math.sin(bis)]);
    }
    return pts;
  }
  // `slit` is wider only in the shop's 3D view, where 0.6 mm cuts are thinner than a pixel; print files use P.slit
  function passInsert(p, layer = 0, slit = P.slit) {
    const b = passBase(p), n = p.n || 8;
    return flatSlab(newMesh(), b.at(seatOff + P.fit), [star(b.at(openOff), n, slit, layer * Math.PI / n)], 0, P.ti);
  }
  function passRing(p) {
    const b = passBase(p);
    return tube(newMesh(), b, [[0, P.lip], [P.ringT - CHAMFER, P.lip], [P.ringT, P.lip - CHAMFER]], [[0, -CLEAR - P.fit], [P.ringT, -CLEAR - P.fit]]);
  }

  // ---------------- the parts of an item, fitted together and ready to print ----------------
  // returns [{ id, name, mat: "PETG"|"TPU", colour, mesh (fitted, face on z = 0), print (on the bed), note }]
  // opts.show: for the shop's 3D view (flap cuts drawn wide enough to see; `mesh` is then not for printing, `print` is)
  function parts(it, opts = {}) {
    if (it.k === "grille" && isXXL(it)) {
      const keys = xxlKeys(it), out = xxlPieces(it).map((p, n) => { const m = xxlPiece(it, p); return { id: "piece" + (n + 1), name: p.name, mat: "PETG", colour: it.c, mesh: m, print: onBed(m), note: "Face down on the bed, no supports. Glue the pieces together with the keys." }; });
      out.push({ id: "keys", name: `Joining keys (${keys.count}${keys.centre ? " + centre" : ""})`, mat: "PETG", colour: it.c, mesh: keys.placed, print: onBed(keys.flat), note: "Flat, no supports. Two spare bow-ties. Glue one into each pair of pockets across a join." });
      return out;
    }
    if (it.k === "grille") {
      const m = grille(it);
      return [{ id: "grille", name: "Grille", mat: "PETG", colour: it.c, mesh: m, print: onBed(m), note: "Face down on the bed, no supports." }];
    }
    const F = P.flange, out = [];
    const fr = passFrame(it);
    out.push({ id: "frame", name: "Frame", mat: "PETG", colour: it.c, mesh: fr, print: onBed(fr), note: "Lip face down on the bed, no supports." });
    const layers = it.dl ? 2 : 1;
    for (let l = 0; l < layers; l++) {
      const ins = passInsert(it, l), shown = opts.show ? passInsert(it, l, Math.max(1.4, Math.max(it.w, it.d) * 0.03)) : ins;
      out.push({ id: "flaps" + (l + 1), name: layers > 1 ? `Flaps ${l + 1} of 2` : "Flaps", mat: "TPU", colour: it.t, mesh: moved(shown, 0, 0, F + l * P.ti), print: onBed(ins), note: "Flat, no supports. Pops into the back of the frame, past the little bead." });
    }
    if (it.fx === "ring") {
      const r = passRing(it);
      out.push({ id: "ring", name: "Back ring", mat: "PETG", colour: it.c, mesh: moved(r, 0, 0, F + (it.pn || 6)), print: onBed(r), note: "Flat side down. Presses onto the sleeve behind the panel." });
    }
    return out;
  }
  // the panel or wall it goes in, for the preview: a slab with the customer's hole in it
  function panel(it) {
    const back = it.k === "grille" ? (it.pt === "louvre" && it.sh !== "round" ? LOUVRE_D : FACE) : P.flange;
    const thick = it.k === "grille" ? (it.mt === "push" ? Math.max(legLen(it) + 1, it.pn || 16) : 16) : (it.pn || 6);
    const base = it.k === "grille" ? (it.sh === "round" ? outline(it.d, it.d, it.d / 2, 24) : outline(it.w, it.h, 0.5, 2)) : passBase(it);
    const edge = Math.max(36, Math.min(60, Math.max(base.w, base.h) * 0.35)), W = base.w + 2 * edge, H = base.h + 2 * edge;
    return flatSlab(newMesh(), rr(W, H, 2, 2), [base.at(0)], back, back + thick);
  }

  // ---------------- checking an item, sizes, prices ----------------
  const LIMITS = { grille: { min: 40, max: XXL.MAX - 20, maxOne: H2D_MAX - 20, maxScrew: H2D_MAX - 30 }, pass: { min: 20, max: 250 } };
  function problems(it) {
    const out = [];
    if (it.k === "grille") {
      const s = grilleSizes(it), L = LIMITS.grille, big = Math.max(s.hw, s.hh);
      if (Math.min(s.hw, s.hh) < L.min) out.push(`The smallest cut-out we make is ${L.min} mm.`);
      if (it.mt === "screw" && big > L.maxScrew) out.push(`Screw-on grilles go up to ${L.maxScrew} mm. Bigger ones are push-in, printed in pieces.`);
      else if (it.sh === "round" && big > L.maxOne) out.push(`Round grilles go up to ${L.maxOne} mm across.`);
      else if (big > L.max) out.push(`The biggest grille we make is ${L.max} mm (printed in four pieces).`);
      if (it.mt === "push" && (it.pn || 16) < 6) out.push("Push-in legs need a panel at least 6 mm thick. Pick screw-on for thin panels.");
    } else {
      const s = passSizes(it), L = LIMITS.pass;
      if (Math.min(s.w, s.h) < L.min) out.push(`The smallest hole we make is ${L.min} mm.`);
      if (Math.max(s.w, s.h) > L.max) out.push(`The biggest hole we make is ${L.max} mm.`);
      if (it.fx === "push" && (it.pn || 6) < 8) out.push("Push-in needs a panel at least 8 mm thick. Use the clamp ring for windows and thin panels.");
    }
    return out;
  }
  function price(it) {
    if (it.k === "grille" && isXXL(it)) {
      const s = grilleSizes(it), area = s.W * s.H, band = PRICES.xxl.find(b => area <= b.upTo) || PRICES.xxl[PRICES.xxl.length - 1];
      const extra = (PRICES.grilleExtra[it.pt] || 0) * band.upTo / (H2D_MAX * H2D_MAX);   // by the band, so it matches the store's version (catalogue)
      return { band: band.id, each: +(Math.ceil(band.p + extra) - 0.05).toFixed(2) };
    }
    if (it.k === "grille") {
      const s = grilleSizes(it), area = s.W * s.H, band = PRICES.grille.find(b => area <= b.upTo) || PRICES.grille[PRICES.grille.length - 1];
      const extra = PRICES.grilleExtra[it.pt === "louvre" && it.sh === "round" ? "" : it.pt] || 0;
      return { band: band.id, each: +(band.p + extra).toFixed(2) };
    }
    const s = passSizes(it), big = Math.max(s.w, s.h), band = PRICES.pass.find(b => big <= b.upTo) || PRICES.pass[PRICES.pass.length - 1];
    const extra = (it.dl ? PRICES.passExtra.double : 0) + (it.fx === "ring" ? PRICES.passExtra.ring : 0);
    return { band: band.id, each: +(band.p + extra).toFixed(2) };
  }
  // The store's version (SKU) for an item: RTH-G-<S|M|L>[-MESH|-LOUV] for grilles, RTH-P-<S|M|L|XL>[-2L][-RING] for
  // pass-throughs. catalogue() lists every one with its price and options, for making the Shopify products.
  function sku(it) {
    const b = price(it).band;
    if (it.k === "grille") return `RTH-G-${b}${it.pt === "mesh" ? "-MESH" : it.pt === "louvre" && it.sh !== "round" ? "-LOUV" : ""}`;
    return `RTH-P-${b}${it.dl ? "-2L" : ""}${it.fx === "ring" ? "-RING" : ""}`;
  }
  function catalogue() {
    const sizes = { S: "Small", M: "Medium", L: "Large", XL: "Extra large" }, out = { grille: [], pass: [] };
    for (const b of PRICES.grille) for (const [pt, ex, name] of [["", 0, "Slots or honeycomb"], ["-MESH", PRICES.grilleExtra.mesh, "Fine mesh"], ["-LOUV", PRICES.grilleExtra.louvre, "Louvre"]])
      out.grille.push({ sku: `RTH-G-${b.id}${pt}`, price: +(b.p + ex).toFixed(2), options: [`${sizes[b.id]} (${b.say} mm)`, name] });
    for (const b of PRICES.xxl) for (const [pt, ex, name] of [["", 0, "Slots or honeycomb"], ["-MESH", PRICES.grilleExtra.mesh, "Fine mesh"], ["-LOUV", PRICES.grilleExtra.louvre, "Louvre"]])
      out.grille.push({ sku: `RTH-G-${b.id}${pt}`, price: +(Math.ceil(b.p + ex * b.upTo / (H2D_MAX * H2D_MAX)) - 0.05).toFixed(2), options: [`${b.id} in pieces (${b.say} mm)`, name] });
    for (const b of PRICES.pass) for (const dl of [0, 1]) for (const ring of [0, 1])
      out.pass.push({ sku: `RTH-P-${b.id}${dl ? "-2L" : ""}${ring ? "-RING" : ""}`, price: +(b.p + (dl ? PRICES.passExtra.double : 0) + (ring ? PRICES.passExtra.ring : 0)).toFixed(2),
        options: [`${sizes[b.id]} (holes up to ${b.upTo} mm)`, dl ? "Two layers" : "One layer", ring ? "Clamp ring" : "Push-in"] });
    return out;
  }
  const mm = v => (Math.round(v * 10) / 10).toString();
  function describe(it) {
    if (it.k === "grille") {
      const s = grilleSizes(it), hole = it.sh === "round" ? `Ø${mm(it.d)}` : `${mm(it.w)} × ${mm(it.h)}`;
      const pat = it.sh === "round" && it.pt === "louvre" ? "Slots" : GRILLE.patterns[it.pt];
      const pieces = isXXL(it) ? xxlPieces(it).length : 1;
      return `${GRILLE.mounts[it.mt]} ${it.sh === "round" ? "round " : ""}vent grille, ${pat.toLowerCase()}, for a ${hole} mm hole${pieces > 1 ? `, in ${pieces} pieces with joining keys` : ""}, ${it.c}${it.q > 1 ? ` (× ${it.q})` : ""}`;
    }
    const hole = it.sh === "round" ? `Ø${mm(it.d)}` : it.sh === "square" ? `${mm(it.w)} × ${mm(it.w)}` : `${mm(it.w)} × ${mm(it.h)}`;
    return `${PASS.shapes[it.sh]} cable pass-through for a ${hole} mm hole in a ${mm(it.pn)} mm panel, ${it.n} flaps${it.dl ? " × 2 layers" : ""}, ${PASS.fixings[it.fx].toLowerCase()}, ${it.c} frame / ${it.t} flaps${it.q > 1 ? ` (× ${it.q})` : ""}`;
  }

  // ---------------- items and design codes (RTH1-) ----------------
  const DEFAULTS = {
    grille: { k: "grille", sh: "rect", w: 280, h: 130, d: 150, mt: "push", pt: "slots", pn: 16, c: "White", q: 1 },
    pass: { k: "pass", sh: "round", w: 60, h: 30, d: 50, pn: 6, fx: "ring", n: 8, dl: 0, c: "White", t: "Black", q: 1 },
  };
  const num = (v, lo, hi, dflt) => { v = +v; return Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v * 10) / 10)) : dflt; };
  const oneOf = (v, list, dflt) => list.includes(v) ? v : dflt;
  function clean(it) {
    const k = it && it.k === "pass" ? "pass" : "grille", D = DEFAULTS[k], o = { ...D, ...(it || {}), k };
    o.w = num(o.w, 10, 640, D.w); o.h = num(o.h, 10, 640, D.h); o.d = num(o.d, 10, 640, D.d); o.pn = num(o.pn, 1, 40, D.pn); o.q = Math.round(num(o.q, 1, 20, 1));
    if (k === "grille") {
      o.sh = oneOf(o.sh, Object.keys(GRILLE.shapes), D.sh); o.mt = oneOf(o.mt, Object.keys(GRILLE.mounts), D.mt); o.pt = oneOf(o.pt, Object.keys(GRILLE.patterns), D.pt);
      o.c = oneOf(o.c, PETG.map(c => c[0]), D.c);
      return { k, sh: o.sh, w: o.w, h: o.h, d: o.d, mt: o.mt, pt: o.pt, pn: o.pn, c: o.c, q: o.q };
    }
    o.sh = oneOf(o.sh, Object.keys(PASS.shapes), D.sh); o.fx = oneOf(o.fx, Object.keys(PASS.fixings), D.fx); o.n = oneOf(+o.n, PASS.slices, D.n); o.dl = o.dl ? 1 : 0;
    o.c = oneOf(o.c, PETG.map(c => c[0]), D.c); o.t = oneOf((({ Lavender: "Violet", "Pastel Rose": "Peach", Bubblegum: "Pink" })[o.t] || o.t), TPU.map(c => c[0]), D.t);
    return { k, sh: o.sh, w: o.w, h: o.h, d: o.d, pn: o.pn, fx: o.fx, n: o.n, dl: o.dl, c: o.c, t: o.t, q: o.q };
  }
  const b64 = s => (typeof btoa === "function" ? btoa(unescape(encodeURIComponent(s))) : Buffer.from(s, "utf8").toString("base64")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64 = s => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return typeof atob === "function" ? decodeURIComponent(escape(atob(s))) : Buffer.from(s, "base64").toString("utf8"); };
  const encode = d => "RTH1-" + b64(JSON.stringify({ n: d.n || "", o: d.o.map(clean) }));
  function decode(text) {
    const m = String(text || "").match(/RTH1-([A-Za-z0-9_-]+)/);
    if (!m) throw new Error("it doesn't look like a hardware code (they start with RTH1-)");
    let d; try { d = JSON.parse(unb64(m[1])); } catch { throw new Error("the code is damaged or cut short"); }
    if (!d || !Array.isArray(d.o) || !d.o.length) throw new Error("the code has no items in it");
    return { n: String(d.n || "").slice(0, 40), o: d.o.slice(0, 20).map(clean) };
  }

  // ---------------- print files ----------------
  function stl(m, name = "part") {
    const n = m.tris.length / 3, buf = new ArrayBuffer(84 + n * 50), dv = new DataView(buf), V = m.verts;
    const head = ("RT3D " + name).slice(0, 79); for (let i = 0; i < head.length; i++) dv.setUint8(i, head.charCodeAt(i) & 127);
    dv.setUint32(80, n, true);
    for (let t = 0; t < n; t++) {
      const o = 84 + t * 50, a = m.tris[t * 3] * 3, b = m.tris[t * 3 + 1] * 3, c = m.tris[t * 3 + 2] * 3;
      const ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], wx = V[c] - V[a], wy = V[c + 1] - V[a + 1], wz = V[c + 2] - V[a + 2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz) || 1;
      [nx / l, ny / l, nz / l, V[a], V[a + 1], V[a + 2], V[b], V[b + 1], V[b + 2], V[c], V[c + 1], V[c + 2]].forEach((v, i) => dv.setFloat32(o + i * 4, v, true));
    }
    return buf;
  }
  const DENSITY = { PETG: 1.27, TPU: 1.21 };     // g/cm³
  const grams = (m, mat) => Math.abs(volume(m)) / 1000 * DENSITY[mat];

  return {
    PETG, TPU, PRICES, GRILLE, PASS, LIMITS, DEFAULTS, H2D_MAX, XXL, isXXL, xxlPieces,
    parts, panel, grilleSizes, passSizes, problems, price, sku, catalogue, describe, clean, encode, decode,
    stl, grams, volume, bounds, merge, mm,
  };
})();
if (typeof module !== "undefined") module.exports = Hardware;
