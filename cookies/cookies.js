// RT3D cookie cutters (2026-12-04, prototype): a cookie cutter and an optional stamp (embosser) that fits inside the cut
// cookie. Research and plan: reports\Cookie cutter customiser plan.md. Four kinds, one engine:
//  - name:   the name itself, puffed out into one bubbly cookie; the stamp presses the name in
//  - shape:  a classic shape (circle, fluted, plaque, heart, star, cloud, bauble, tree…); the stamp carries words + icons
//  - char:   one big letter or number in a chunky font; optional stamp with a little name
//  - animal: a silhouette from the shared icon library (Bumper Studio\web\emotes.js); stamp: its details or a name
// Everything is drawn as pictures in mm (white on black), smoothed and grown with exact distance maps, then turned into
// flat closed parts by the bag tags' outline maker (Tag Studio\web\tags.js, Tags.flatMesh), as the magnets do.
// The cutter is three bands that share the same inside face (the cookie's edge): a thin cutting edge, a stronger body and
// a wide lip to push on. It's shown edge-down, as it's used; it prints lip-down. The stamp is a plate the cookie's shape
// (shrunk to fit inside the cutter) with the design raised on it, MIRRORED, so the pressed cookie reads the right way.
// Also holds the prices and the RTK1- design codes. A future Cookie Studio loads this same file for the print files.
"use strict";

const Cookies = (() => {
  const SIZES = { T: 50, S: 60, M: 80, L: 100, CU: 90, C6: 152, C8: 203, C10: 254 };  // the cookie's longest side (mm); T = cupcake topper
  // stencils: a thin sheet with the design cut through, for icing sugar, cocoa, airbrush or royal icing. Also coffee and cakes.
  const STENCIL_SIZES = ["T", "S", "M", "L", "CU", "C6", "C8", "C10"];
  const SHEET_T = 0.6, RIM_T = 0.8, RIM_W = 4, BRIDGE = 1.2, MIN_CUT = 0.8;   // mm
  const DENSITY = [0.24, 0.16, 0.11];             // pattern icons: big, medium, small (share of the stencil's size)
  const NAME_CAP = { T: 16, S: 22, M: 30, L: 38 }; // name cutters: how tall the capitals are (mm)
  const STICK = { w: 12, below: 7, room: 9, stick: 4.5 };   // cookie pops: the tab for the stick (mm) and the stick itself
  const NAME_MAX_W = 150;                         // name cutters never get wider than this (mm)
  // the cutter (mm): cutting edge, body, lip. All measured outwards from the cookie's edge.
  const EDGE_T = 0.8, EDGE_H = 3, BODY_T = 1.4, LIP_W = 4, LIP_T = 1.6, HEIGHT = 14;
  // the stamp (mm): gap all round so it drops inside the cutter, plate, how far the design stands up, border ring
  const CLEAR = 1.2, PLATE = 3, RELIEF = 2, RING_IN = 2, RING_W = 1.2, MIN_CAP = 6;
  const SMOOTH_IN = 1.2, SMOOTH_OUT = 1.0;        // corners a cutter can follow: inside and outside radii (mm)

  const KINDS = { name: "Name cutter", shape: "Shape + words", char: "Letter or number", animal: "Animals", logo: "Your logo", stencil: "Stencil" };
  const KIND_HINTS = {
    name: "The name itself becomes the cookie: puffed out into one bubbly shape, with the name pressed in by the stamp.",
    shape: "A classic cookie shape with your words pressed in: family names at Christmas, baby showers, weddings, thank-yous.",
    char: "One big letter or number: initials, an age for a birthday, or a whole alphabet in one order.",
    animal: "An animal cookie. Add a name on the stamp if you like.",
    stencil: "A thin stencil to lay on cookies, cakes or coffee: dust icing sugar or cocoa through it, or airbrush and spread royal icing. Words, a logo or a pattern.",
    logo: "Your business logo on every cookie: for bakeries, cafés, markets, events and corporate gifts. Upload it and see it pressed in.",
  };
  // shapes drawn here (in a box w × h mm), then the ones taken from the icon library
  const SHAPES = {
    circle: { label: "Circle", group: "Classic", a: 1 },
    fluted: { label: "Fluted circle", group: "Classic", a: 1 },
    plaque: { label: "Plaque", group: "Classic", a: 1.38 },
    square: { label: "Square", group: "Classic", a: 1 },
    heart: { label: "Heart", group: "Classic", emote: "Heart" },
    star: { label: "Star", group: "Classic", a: 1.05 },
    cloud: { label: "Cloud", group: "Classic", emote: "Cloud" },
    bauble: { label: "Bauble", group: "Christmas", a: 0.86 },
    tree: { label: "Christmas tree", group: "Christmas", emote: "Pine tree" },
    ginger: { label: "Gingerbread", group: "Christmas", a: 0.86 },
    snowman: { label: "Snowman", group: "Christmas", emote: "Snowman" },
    gift: { label: "Present", group: "Christmas", emote: "Gift" },
    egg: { label: "Easter egg", group: "Easter", a: 0.78 },
    bunny: { label: "Bunny", group: "Easter", emote: "Rabbit" },
    chick: { label: "Chick", group: "Easter", emote: "Bird" },
    carrot: { label: "Carrot", group: "Easter", emote: "Carrot" },
    rings: { label: "Wedding rings", group: "Love and weddings", a: 1.54 },
    dress: { label: "Wedding dress", group: "Love and weddings", a: 0.8 },
    cake: { label: "Cake", group: "Love and weddings", emote: "Cake" },
    flower: { label: "Flower", group: "Love and weddings", emote: "Flower" },
    cup: { label: "Teacup", group: "Love and weddings", emote: "Coffee" },
    balloon: { label: "Balloon", group: "Party and baby", emote: "Balloon" },
    cupcake: { label: "Cupcake", group: "Party and baby", emote: "Cupcake" },
    bottle: { label: "Baby bottle", group: "Party and baby", emote: "Baby bottle" },
    onesie: { label: "Baby onesie", group: "Party and baby", a: 1.05 },
    pram: { label: "Pram", group: "Party and baby", a: 1.18 },
    rattle: { label: "Rattle", group: "Party and baby", a: 0.55 },
    foot: { label: "Footprint", group: "Party and baby", a: 0.62 },
    pumpkin: { label: "Pumpkin", group: "Halloween", emote: "Pumpkin" },
    ghost: { label: "Ghost", group: "Halloween", emote: "Ghost" },
    bat: { label: "Bat", group: "Halloween", emote: "Bat" },
    bone: { label: "Bone", group: "Dog treats", emote: "Bone", rot: 30 },
    paw: { label: "Paw", group: "Dog treats", emote: "Paw" },
    doghead: { label: "Dog head", group: "Dog treats", emote: "Dog" },
  };
  const ANIMALS = ["Koala", "Kangaroo", "Wombat", "Platypus", "Echidna", "Emu", "Kookaburra", "Cockatoo", "Quokka", "Crocodile", "Teddy bear", "Dog", "Cat", "Rabbit", "Dinosaur", "Unicorn", "Horse", "Elephant",
    "Panda", "Pig", "Cow", "Sheep", "Duck", "Owl", "Penguin", "Bird", "Fish", "Shark", "Dolphin", "Turtle", "Butterfly", "Ladybird"];
  const STAMPS = { words: "Words", details: "Animal details", none: "No stamp" };
  const MAX_CHARS = [18, 22];
  // PETG (decided 2026-12-05: tougher than PLA and copes better with warm kitchens). Bambu PETG HF colours, to settle
  // against the real spools before going live. The build writes these into data.json.
  const PETG = [["White", "#f2f2ee"], ["Cream", "#efe3c4"], ["Yellow", "#f5c518"], ["Orange", "#f07f1e"], ["Red", "#cf2a2a"],
    ["Peanut Brown", "#8a5a36"], ["Lime Green", "#8ccf3c"], ["Green", "#2f8f3f"], ["Forest Green", "#2c5a3a"], ["Lake Blue", "#3f8fd2"],
    ["Blue", "#1f4fb0"], ["Grey", "#9a9da3"], ["Dark Grey", "#4b4e54"], ["Black", "#1d1e20"]];
  const PRICES = { cutter: { T: 7.95, S: 9.95, M: 11.95, L: 13.95 }, name: { T: 9.95, S: 12.95, M: 14.95, L: 17.95 }, stamp: { T: 5, S: 7, M: 8, L: 10 },
    logo: { T: 29.95, S: 34.95, M: 39.95, L: 49.95 },
    stencil: { T: 8.95, S: 9.95, M: 11.95, L: 13.95, CU: 9.95, C6: 19.95, C8: 24.95, C10: 29.95 }, stencilLogo: 10 };   // logo stamp + cutter together (each logo is checked and proofed by hand)
  const WRAP_MAX = 20;                            // "follow my logo": the furthest apart (mm) logo pieces can be and still be joined
  const THIN = 0.4;                               // logo lines thinner than twice this (mm) won't press in clearly
  const SET_AT = 4, SET_OFF = 0.10;               // 10% off 4 or more in one order

  // ---- masks: Uint8Array per pixel, 1 = inside ----
  const canvasMm = (wmm, hmm, cell) => Tags.canvasMm(wmm, hmm, cell);
  const maskOf = c => { const d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data, m = new Uint8Array(c.width * c.height); for (let i = 0; i < m.length; i++) m[i] = d[i * 4] > 127 && d[i * 4 + 3] > 127 ? 1 : 0; return m; };
  function toCanvas(m, cols, rows) {
    const c = document.createElement("canvas"); c.width = cols; c.height = rows;
    const g = c.getContext("2d"), img = g.createImageData(cols, rows);
    for (let i = 0; i < m.length; i++) { const v = m[i] ? 255 : 0; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0); return c;
  }
  // exact distances (Felzenszwalb), as in magnets.js: for every pixel, how far (pixels) to the nearest pixel where m is `to`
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
  // everything the outside can't reach is filled: letters and animals lose their holes (a cutter can't cut an island)
  function filled(m, cols, rows) {
    const seen = new Uint8Array(m.length), stack = new Int32Array(m.length); let sp = 0;
    const push = i => { if (!m[i] && !seen[i]) { seen[i] = 1; stack[sp++] = i; } };
    for (let x = 0; x < cols; x++) { push(x); push((rows - 1) * cols + x); }
    for (let y = 0; y < rows; y++) { push(y * cols); push(y * cols + cols - 1); }
    while (sp) {
      const i = stack[--sp], x = i % cols;
      if (x > 0) push(i - 1); if (x < cols - 1) push(i + 1); if (i >= cols) push(i - cols); if (i < m.length - cols) push(i + cols);
    }
    const o = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) o[i] = seen[i] ? 0 : 1; return o;
  }
  // how many separate pieces a mask is in (4-connected)
  function pieces(m, cols, rows) {
    const seen = new Uint8Array(m.length), stack = new Int32Array(m.length); let n = 0;
    for (let s = 0; s < m.length; s++) {
      if (!m[s] || seen[s]) continue;
      n++; let sp = 0; seen[s] = 1; stack[sp++] = s;
      while (sp) {
        const i = stack[--sp], x = i % cols;
        for (const j of [x > 0 ? i - 1 : -1, x < cols - 1 ? i + 1 : -1, i - cols, i + cols]) if (j >= 0 && j < m.length && m[j] && !seen[j]) { seen[j] = 1; stack[sp++] = j; }
      }
    }
    return n;
  }
  const and = (a, b) => { const o = new Uint8Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] & b[i]; return o; };
  const any = m => { for (let i = 0; i < m.length; i++) if (m[i]) return true; return false; };

  // ---- icons and text ----
  const emote = name => typeof Emotes !== "undefined" ? Emotes.list.find(e => e.name === name) : null;
  // the part of the 24 grid an icon really covers (measured once), so it can be scaled to fill its box
  const boxes = new Map();
  // rot (degrees) turns the icon about its middle first (the library's bone lies diagonally)
  function emoteBox(e, rot = 0) {
    const key = e.name + "@" + rot;
    if (boxes.has(key)) return boxes.get(key);
    const c = document.createElement("canvas"); c.width = c.height = 480; const g = c.getContext("2d"); g.fillStyle = "#fff";
    g.translate(240, 240); g.rotate(rot * Math.PI / 180); g.translate(-120, -120); Emotes.draw(g, e, 0, 0, 240);
    const d = g.getImageData(0, 0, 480, 480).data; let x0 = 480, y0 = 480, x1 = 0, y1 = 0;
    for (let y = 0; y < 480; y++) for (let x = 0; x < 480; x++) if (d[(y * 480 + x) * 4 + 3] > 127) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const b = { x: x0 / 10 - 12, y: y0 / 10 - 12, w: (x1 - x0 + 1) / 10, h: (y1 - y0 + 1) / 10 };
    boxes.set(key, b); return b;
  }
  const drawEmoteIn = (g, e, x, y, w, h, rot = 0) => {
    const b = emoteBox(e, rot), k = Math.min(w / b.w, h / b.h);
    g.save(); g.translate(x + (w - b.w * k) / 2 - b.x * k, y + (h - b.h * k) / 2 - b.y * k);
    if (rot) { g.translate(12 * k, 12 * k); g.rotate(rot * Math.PI / 180); g.translate(-12 * k, -12 * k); }
    Emotes.draw(g, e, 0, 0, 24 * k); g.restore();
  };

  const capShares = new Map();
  function capShare(font) {
    if (capShares.has(font)) return capShares.get(font);
    const [weight, family] = font.split("|");
    const g = document.createElement("canvas").getContext("2d"); g.font = `${weight} 100px "${family}"`;
    const s = (g.measureText("H").actualBoundingBoxAscent || 72) / 100;
    if (document.fonts && document.fonts.check && document.fonts.check(g.font, "H")) capShares.set(font, s);
    return s;
  }
  // a line of text (icons typed into it are drawn from the icon library), its capitals `cap` mm tall, centred on (cx, base)
  function textLine(g, text, font, cap, cx, base, measureOnly) {
    const [weight, family] = font.split("|"), em = cap / capShare(font);
    g.font = `${weight} ${em}px "${family}"`; g.textBaseline = "alphabetic";
    const E = typeof Emotes !== "undefined" ? Emotes : null, icon = cap * 1.25, gap = cap * 0.12;
    const runs = [];
    for (const ch of E ? E.split(text) : [...text]) {
      const e = E ? E.find(ch) : null;
      if (e) runs.push({ e }); else if (runs.length && runs[runs.length - 1].t !== undefined) runs[runs.length - 1].t += ch; else runs.push({ t: ch });
    }
    let w = 0, up = cap, down = 0;
    for (const r of runs) {
      if (r.e) { r.w = icon; w += icon + gap * 2; up = Math.max(up, cap * 1.12); }
      else { const m = g.measureText(r.t); r.w = m.width; w += r.w; up = Math.max(up, m.actualBoundingBoxAscent); down = Math.max(down, m.actualBoundingBoxDescent); }
    }
    if (!measureOnly) {
      let x = cx - w / 2;
      for (const r of runs) {
        if (r.e) { drawEmoteIn(g, r.e, x + gap, base - cap * 1.12, icon, icon); x += icon + gap * 2; }
        else { g.fillText(r.t, x, base); x += r.w; }
      }
    }
    return { w, up, down };
  }
  const measureLine = (text, font, cap) => textLine(document.createElement("canvas").getContext("2d"), text, font, cap, 0, 0, true);

  // ---- the shapes drawn here, filling a box (x, y, w, h) in the current fill colour ----
  function drawShape(g, key, x, y, w, h) {
    const S = SHAPES[key];
    if (S.emote) { const e = emote(S.emote); if (e) drawEmoteIn(g, e, x, y, w, h, S.rot || 0); return; }
    const p = new Path2D(), cx = x + w / 2, cy = y + h / 2;
    if (key === "circle") p.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
    else if (key === "fluted") {
      const R = w / 2, n = 12;
      for (let i = 0; i <= 720; i++) { const a = i / 720 * Math.PI * 2, r = R * (0.885 + 0.115 * Math.abs(Math.cos(a * n / 2))); i ? p.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)) : p.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
      p.closePath();
    }
    else if (key === "square") p.roundRect(x, y, w, h, w * 0.12);
    else if (key === "star") {
      const R = h * 0.53, r = R * 0.5, ox = cx, oy = y + R;
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; i ? p.lineTo(ox + q * Math.cos(a), oy + q * Math.sin(a)) : p.moveTo(ox + q * Math.cos(a), oy + q * Math.sin(a)); }
      p.closePath();
    }
    else if (key === "plaque") {
      // the classic plaque: a rectangle with scooped corners
      const r = h * 0.2; g.fill(rr(x, y, w, h, 2));
      g.save(); g.globalCompositeOperation = "destination-out";
      for (const [px, py] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) { const c = new Path2D(); c.arc(px, py, r, 0, Math.PI * 2); g.fill(c); }
      g.restore(); return;
    }
    else if (key === "bauble") {
      const r = w / 2; p.arc(cx, y + h - r, r, 0, Math.PI * 2);
      p.roundRect(cx - w * 0.15, y + h * 0.03, w * 0.3, h * 0.16, w * 0.03);
      p.moveTo(cx + w * 0.07, y + h * 0.03); p.arc(cx, y + h * 0.03, w * 0.07, 0, Math.PI * 2);
    }
    else if (key === "ginger") {
      // a gingerbread person: head, body, arms and legs as rounded bars
      const u = h / 100;
      p.arc(cx, y + 17 * u, 16 * u, 0, Math.PI * 2);
      p.roundRect(cx - 17 * u, y + 28 * u, 34 * u, 42 * u, 12 * u);
      limb(p, cx - 10 * u, y + 38 * u, cx - 36 * u, y + 50 * u, 15 * u); limb(p, cx + 10 * u, y + 38 * u, cx + 36 * u, y + 50 * u, 15 * u);
      limb(p, cx - 8 * u, y + 62 * u, cx - 18 * u, y + 91 * u, 17 * u); limb(p, cx + 8 * u, y + 62 * u, cx + 18 * u, y + 91 * u, 17 * u);
    }
    else if (key === "egg") {
      // narrower at the top, fuller at the bottom
      p.moveTo(cx, y); p.bezierCurveTo(cx + w * 0.6, y, cx + w * 0.75, y + h, cx, y + h); p.bezierCurveTo(cx - w * 0.75, y + h, cx - w * 0.6, y, cx, y); p.closePath();
    }
    else if (key === "rings") {
      // two wedding rings overlapping (the cookie is their outline; the stamp can press the circles in)
      const r = h / 2; circ(p, cx - h * 0.27, cy, r); circ(p, cx + h * 0.27, cy, r);
    }
    else if (key === "dress") {
      const u = h / 100;
      p.moveTo(cx - 14 * u, y); p.lineTo(cx - 9 * u, y); p.lineTo(cx - 6 * u, y + 13 * u); p.quadraticCurveTo(cx, y + 18 * u, cx + 6 * u, y + 13 * u);
      p.lineTo(cx + 9 * u, y); p.lineTo(cx + 14 * u, y); p.lineTo(cx + 14 * u, y + 22 * u); p.quadraticCurveTo(cx + 11 * u, y + 34 * u, cx + 10 * u, y + 40 * u);
      p.quadraticCurveTo(cx + 30 * u, y + 70 * u, cx + 40 * u, y + 100 * u); p.lineTo(cx - 40 * u, y + 100 * u); p.quadraticCurveTo(cx - 30 * u, y + 70 * u, cx - 10 * u, y + 40 * u);
      p.quadraticCurveTo(cx - 11 * u, y + 34 * u, cx - 14 * u, y + 22 * u); p.closePath();
    }
    else if (key === "pram") {
      const u = h / 100, x0 = x + 2 * u;
      p.moveTo(x0 + 100 * u, y + 42 * u); p.arc(x0 + 55 * u, y + 42 * u, 45 * u, 0, Math.PI); p.closePath();                         // the basket
      p.moveTo(x0 + 55 * u, y + 42 * u); p.arc(x0 + 55 * u, y + 42 * u, 45 * u, Math.PI, Math.PI * 1.5); p.closePath();               // the hood
      limb(p, x0 + 98 * u, y + 44 * u, x0 + 110 * u, y + 10 * u, 8 * u);                                                             // the handle
      circ(p, x0 + 30 * u, y + 88 * u, 12 * u); circ(p, x0 + 80 * u, y + 88 * u, 12 * u);                                            // the wheels
    }
    else if (key === "rattle") {
      const u = h / 100;
      circ(p, cx, y + 27 * u, 27 * u); limb(p, cx, y + 48 * u, cx, y + 86 * u, 12 * u); circ(p, cx, y + 89 * u, 11 * u);
    }
    else if (key === "foot") {
      // a baby's footprint: the sole and five toes, each overlapping it so the cookie stays one piece
      const u = h / 100, fx = cx - 2 * u;
      p.ellipse(fx, y + 60 * u, 30 * u, 40 * u, 0, 0, Math.PI * 2);
      circ(p, fx - 15 * u, y + 14 * u, 12 * u); circ(p, fx + 4 * u, y + 12 * u, 9 * u); circ(p, fx + 16 * u, y + 19 * u, 7.5 * u);
      circ(p, fx + 25 * u, y + 31 * u, 7 * u); circ(p, fx + 30 * u, y + 44 * u, 6 * u);
    }
    else if (key === "onesie") {
      const u = h / 100;
      p.moveTo(cx - 16 * u, y + 4 * u); p.quadraticCurveTo(cx, y + 16 * u, cx + 16 * u, y + 4 * u);
      p.lineTo(cx + 34 * u, y + 10 * u); p.lineTo(cx + 50 * u, y + 30 * u); p.lineTo(cx + 38 * u, y + 40 * u); p.lineTo(cx + 28 * u, y + 32 * u);
      p.lineTo(cx + 28 * u, y + 70 * u); p.quadraticCurveTo(cx + 30 * u, y + 84 * u, cx + 20 * u, y + 96 * u); p.lineTo(cx + 8 * u, y + 96 * u);
      p.quadraticCurveTo(cx, y + 86 * u, cx - 8 * u, y + 96 * u); p.lineTo(cx - 20 * u, y + 96 * u); p.quadraticCurveTo(cx - 30 * u, y + 84 * u, cx - 28 * u, y + 70 * u);
      p.lineTo(cx - 28 * u, y + 32 * u); p.lineTo(cx - 38 * u, y + 40 * u); p.lineTo(cx - 50 * u, y + 30 * u); p.lineTo(cx - 34 * u, y + 10 * u); p.closePath();
    }
    g.fill(p);
  }
  const rr = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
  const circ = (p, x, y, r) => { p.moveTo(x + r, y); p.arc(x, y, r, 0, Math.PI * 2); };
  // a bar with round ends from (x1, y1) to (x2, y2), t thick
  function limb(p, x1, y1, x2, y2, t) {
    const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a) * t / 2, ny = Math.cos(a) * t / 2;
    p.moveTo(x1 + nx, y1 + ny); p.lineTo(x2 + nx, y2 + ny); p.arc(x2, y2, t / 2, a + Math.PI / 2, a - Math.PI / 2, true);
    p.lineTo(x1 - nx, y1 - ny); p.arc(x1, y1, t / 2, a - Math.PI / 2, a + Math.PI / 2, true); p.closePath();
  }
  const shapeAspect = key => { const S = SHAPES[key]; if (S.a) return S.a; const e = emote(S.emote); if (!e) return 1; const b = emoteBox(e, S.rot || 0); return b.w / b.h; };

  // ---- the outline: what the cookie looks like, as a mask, with a frame big enough for the lip ----
  // returns { m, cols, rows, cell, W, H, art: {x, y, w, h}, draw: g => …(the raw art, for animal details and names), warn }
  function outline(t, cell) {
    const warn = [];
    let w, h, puff = 0, art;
    const size = SIZES[t.z] || SIZES.M;
    if (t.k === "name") {
      const font = t.l[0].font, text = t.l[0].x.trim() || "Name";
      let cap = NAME_CAP[t.z] || NAME_CAP.M, M = measureLine(text, font, cap);
      puff = cap * 0.22;
      if (M.w + puff * 2 > NAME_MAX_W) { const k = (NAME_MAX_W - puff * 2) / M.w; cap *= k; puff *= k; M = measureLine(text, font, cap); warn.push(`A long name: the letters are ${cap.toFixed(0)} mm tall so the cookie stays ${NAME_MAX_W / 10} cm wide.`); }
      w = M.w; h = M.up + M.down;
      art = (g, x, y) => textLine(g, text, font, cap, x + w / 2, y + M.up);
    } else if (t.k === "char") {
      const font = t.font, ch = (t.ch || "A").slice(0, 2);
      const probe = measureLine(ch, font, 100), k = size / (probe.up + probe.down);
      const M = measureLine(ch, font, 100 * k);
      w = M.w; h = M.up + M.down; puff = 1.6;
      art = (g, x, y) => textLine(g, ch, font, 100 * k, x + w / 2, y + M.up);
      if (w > size * 1.6) warn.push("A wide pair: it's sized by height, so it's wider than the others.");
    } else if (t.k === "animal") {
      const e = emote(t.a) || emote("Dog"), b = emoteBox(e), k = size / Math.max(b.w, b.h);
      w = b.w * k; h = b.h * k; puff = 0.6;
      art = (g, x, y) => drawEmoteIn(g, e, x, y, w, h);
    } else if (t.k === "logo" && t.lo && t.logo) {
      // the cutter follows the logo's silhouette
      const L = t.logo, k = size / Math.max(L.w, L.h);
      w = L.w * k; h = L.h * k; puff = 2;
      art = (g, x, y) => g.drawImage(L.canvas, x, y, w, h);
    } else {
      const a = shapeAspect(t.s);
      if (a >= 1) { w = size; h = size / a; } else { h = size; w = size * a; }
      art = (g, x, y) => drawShape(g, t.s, x, y, w, h);
    }
    const pop = !!t.p && t.k !== "name", wrap = t.k === "logo" && t.lo && t.logo;
    const PAD = puff + LIP_W + 2.5 + (wrap ? WRAP_MAX : 0), W = w + PAD * 2, H = h + PAD * 2 + (pop ? STICK.room : 0);
    const { c, g } = canvasMm(W, H, cell); art(g, PAD, PAD);
    const cols = c.width, rows = c.height, raw = maskOf(c), px = r => r / cell;
    let m = raw;
    if (wrap) {
      // a logo in several pieces becomes ONE cookie: grow until the pieces join, then shrink back to `puff` round the logo,
      // which leaves smooth bridges between them
      let R = puff, g2 = filled(grown(raw, cols, rows, px(R)), cols, rows);
      while (pieces(g2, cols, rows) > 1 && R < WRAP_MAX) { R += 2; g2 = filled(grown(raw, cols, rows, px(R)), cols, rows); }
      m = R > puff ? shrunk(g2, cols, rows, px(R - puff)) : g2;
      if (R > puff + 6) warn.push("Your logo is in separate pieces, so the cookie is drawn round all of them. Pick a shape if you'd rather have a neater cookie.");
    } else if (puff) m = grown(m, cols, rows, px(puff));
    m = filled(m, cols, rows);
    // cookie pops: a tab at the bottom, in the middle, so the stick has plenty of dough to go into
    let stick = null;
    if (pop) {
      const cx = Math.round((PAD + w / 2) / cell); let low = -1;
      for (let y = rows - 1; y >= 0 && low < 0; y--) for (let dx = -2; dx <= 2; dx++) if (m[y * cols + cx + dx]) { low = y; break; }
      if (low >= 0) {
        const half = px(STICK.w / 2), top = low - px(6), bot = Math.min(rows - 2, low + px(STICK.below)), r = px(3);
        for (let y = Math.max(0, Math.round(top)); y <= bot; y++) for (let x = Math.round(cx - half); x <= cx + half; x++) {
          const ex = Math.max(0, Math.abs(x - cx) - (half - r)), ey = Math.max(0, y - (bot - r));
          if (ex * ex + ey * ey <= r * r) m[y * cols + x] = 1;
        }
        m = shrunk(grown(m, cols, rows, px(2.5)), cols, rows, px(2.5));     // soften where the tab meets the cookie
        stick = { x: cx * cell, y: bot * cell - 3 };
      }
    }
    // round off what a cutter can't follow: close up narrow gaps and inside corners, then blunt thin tips
    m = shrunk(grown(m, cols, rows, px(SMOOTH_IN)), cols, rows, px(SMOOTH_IN));
    m = grown(shrunk(m, cols, rows, px(SMOOTH_OUT)), cols, rows, px(SMOOTH_OUT));
    return { m, raw, cols, rows, cell, W, H, art: { x: PAD, y: PAD, w, h }, draw: art, stick, warn };
  }

  // ---- the stamp's design (as it will read on the cookie, NOT mirrored yet) ----
  // fits the words into `safe` (the plate shrunk by a margin), as big as they'll go, centred on the safe area
  function fitWords(O, safe, lines) {
    const { cols, rows, cell } = O;
    let sx = 0, sy = 0, n = 0, y0 = rows, y1 = 0;
    for (let i = 0; i < safe.length; i++) if (safe[i]) { const x = i % cols, y = (i - x) / cols; sx += x; sy += y; n++; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (!n) return null;
    const cx = sx / n * cell, cy = sy / n * cell, room = (y1 - y0) * cell;
    const ratio = [1, 0.62], gapK = 0.38;
    const layout = cap => {
      const Ms = lines.map((l, i) => measureLine(l.x, l.font, cap * ratio[i]));
      const total = Ms.reduce((s, M) => s + M.up + M.down, 0) + gapK * cap * (Ms.length - 1);
      return { Ms, total };
    };
    const draw = cap => {
      const { c, g } = canvasMm(O.W, O.H, cell), { Ms, total } = layout(cap);
      let y = cy - total / 2;
      lines.forEach((l, i) => { y += Ms[i].up; textLine(g, l.x, l.font, cap * ratio[i], cx, y); y += Ms[i].down + gapK * cap; });
      return maskOf(c);
    };
    const fits = m => { for (let i = 0; i < m.length; i++) if (m[i] && !safe[i]) return false; return true; };
    // the biggest capitals that fit: start from the room there is and halve the gap a few times
    let lo = 0, hi = room / (1 + (lines.length > 1 ? ratio[1] + gapK : 0)), best = null;
    for (let k = 0; k < 9; k++) { const mid = (lo + hi) / 2, m = draw(mid); if (fits(m)) { lo = mid; best = m; } else hi = mid; }
    return best ? { m: best, cap: lo } : null;
  }

  // the logo (white on clear, L.canvas, L.w × L.h) as big as it fits in `safe`, with an optional line of words under it
  function fitLogo(O, safe, L, line) {
    const { cols, rows, cell } = O;
    let sx = 0, sy = 0, n = 0, y0 = rows, y1 = 0;
    for (let i = 0; i < safe.length; i++) if (safe[i]) { const x = i % cols, y = (i - x) / cols; sx += x; sy += y; n++; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (!n) return null;
    const cx = sx / n * cell, cy = sy / n * cell, room = (y1 - y0) * cell;
    const draw = s => {
      const { c, g } = canvasMm(O.W, O.H, cell), lw = s * L.w / L.h, cap = s * 0.17, gap = s * 0.12;
      const M = line ? measureLine(line.x, line.font, cap) : null, total = s + (M ? gap + M.up + M.down : 0);
      const y = cy - total / 2;
      g.imageSmoothingEnabled = true; g.drawImage(L.canvas, cx - lw / 2, y, lw, s);
      if (M) textLine(g, line.x, line.font, cap, cx, y + s + gap + M.up);
      return { m: maskOf(c), cap };
    };
    const fits = m => { for (let i = 0; i < m.length; i++) if (m[i] && !safe[i]) return false; return true; };
    let lo = 0, hi = room, best = null;
    for (let k = 0; k < 10; k++) { const mid = (lo + hi) / 2, d = draw(mid); if (fits(d.m)) { lo = mid; best = d; } else hi = mid; }
    return best ? { m: best.m, size: lo, cap: best.cap } : null;
  }

  // ---- stencils ----
  // every piece of the sheet labelled; returns { lab, n, sizes }
  function label(m, cols) {
    const lab = new Int32Array(m.length), stack = new Int32Array(m.length), sizes = [0]; let n = 0;
    for (let s = 0; s < m.length; s++) {
      if (!m[s] || lab[s]) continue;
      n++; let sp = 0, c = 0; lab[s] = n; stack[sp++] = s;
      while (sp) {
        const i = stack[--sp], x = i % cols; c++;
        for (const j of [x > 0 ? i - 1 : -1, x < cols - 1 ? i + 1 : -1, i - cols, i + cols]) if (j >= 0 && j < m.length && m[j] && !lab[j]) { lab[j] = n; stack[sp++] = j; }
      }
      sizes.push(c);
    }
    return { lab, n, sizes };
  }
  // Islands (the middles of O, A, B, e…) would fall out of a stencil: tie each one to the rest of the sheet with thin
  // upright bridges through the cut, above and below it, like a stencil font.
  // pictures (animals): little bits more than ~5 mm from the sheet are dusted over; the rest get one bridge, the shortest of up/down/left/right; big islands get the
  // opposite one too. Letters keep two upright bridges each (looks like a stencil font).
  function shortBridges(sheet, lab, k, b, cols, rows, bw, bigPx, maxPx) {
    const cx = Math.round((b[0] + b[1]) / 2), cy = Math.round((b[2] + b[3]) / 2), half = Math.max(1, Math.round(bw / 2));
    const runs = [];
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      let x = dx ? (dx < 0 ? b[0] : b[1]) : cx, y = dy ? (dy < 0 ? b[2] : b[3]) : cy;
      while (x >= 0 && y >= 0 && x < cols && y < rows && lab[y * cols + x] !== k) { x -= dx; y -= dy; }   // onto the island
      while (x >= 0 && y >= 0 && x < cols && y < rows && lab[y * cols + x] === k) { x += dx; y += dy; }   // off it
      const x0 = x, y0 = y;
      while (x >= 0 && y >= 0 && x < cols && y < rows && !sheet[y * cols + x]) { x += dx; y += dy; }      // across the cut
      if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
      runs.push({ dx, dy, x0, y0, x, y, len: Math.abs(x - x0) + Math.abs(y - y0) });
    }
    runs.sort((p, q) => p.len - q.len);
    // too far from the sheet for a short bridge (a koala's eyes): let the sugar cover it instead
    if (!runs.length || runs[0].len > maxPx) { for (let i = 0; i < lab.length; i++) if (lab[i] === k) sheet[i] = 0; return 0; }
    const pick = [runs[0]];
    if (Math.max(b[1] - b[0], b[3] - b[2]) > bigPx) { const opp = runs.find(r => r.dx === -runs[0].dx && r.dy === -runs[0].dy); if (opp && opp.len <= maxPx) pick.push(opp); }
    for (const r of pick) {
      for (let s = 0; s <= r.len; s++) {
        const x = r.x0 + r.dx * s, y = r.y0 + r.dy * s;
        for (let o = -half; o <= half; o++) { const X = r.dx ? x : x + o, Y = r.dy ? y : y + o; if (X >= 0 && Y >= 0 && X < cols && Y < rows) sheet[Y * cols + X] = 1; }
      }
    }
    return pick.length;
  }
  function bridge(sheet, cols, rows, bw, shortest = 0, maxPx = Infinity) {
    let added = 0;
    for (let round = 0; round < 6; round++) {
      const { lab, n, sizes } = label(sheet, cols);
      if (n <= 1) break;
      let main = 1; for (let k = 2; k <= n; k++) if (sizes[k] > sizes[main]) main = k;
      const box = new Map();
      for (let i = 0; i < lab.length; i++) { const k = lab[i]; if (!k || k === main) continue; const x = i % cols, y = (i - x) / cols, b = box.get(k); if (!b) box.set(k, [x, x, y, y]); else { if (x < b[0]) b[0] = x; if (x > b[1]) b[1] = x; if (y < b[2]) b[2] = y; if (y > b[3]) b[3] = y; } }
      if (shortest) { for (const [k, b] of box) added += shortBridges(sheet, lab, k, b, cols, rows, bw, shortest, maxPx); continue; }
      for (const [k, b] of box) {
        const cx = Math.round((b[0] + b[1]) / 2), half = Math.max(1, Math.round(bw / 2));
        for (const dir of [-1, 1]) {
          // from the island's edge in this column, out through the cut until the sheet carries on
          let y = dir < 0 ? b[2] : b[3];
          while (y >= 0 && y < rows && lab[y * cols + cx] !== k) y -= dir;              // find the island in this column
          if (y < 0 || y >= rows) continue;
          while (y >= 0 && y < rows && lab[y * cols + cx] === k) y += dir;              // step out of it
          const y0 = y; while (y >= 0 && y < rows && !sheet[y * cols + cx]) y += dir;   // cross the cut
          if (y < 0 || y >= rows) continue;
          for (let yy = Math.min(y0, y); yy <= Math.max(y0, y); yy++) for (let x = cx - half; x <= cx + half; x++) if (x >= 0 && x < cols) sheet[yy * cols + x] = 1;
          added++;
        }
      }
    }
    return added;
  }
  function buildStencil(t, cell) {
    const warn = [], size = SIZES[t.z] || 80, f = Math.min(1.6, size / 80);
    cell = Math.max(cell, size / 650);                                   // big cake stencils: keep the picture a sensible size
    const a = shapeAspect(t.s); let w, h;
    if (a >= 1) { w = size; h = size / a; } else { h = size; w = size * a; }
    const FRAME = Math.min(18, Math.max(8, size * 0.12)), PAD = FRAME + 2, W = w + PAD * 2, H = h + PAD * 2;
    const { c, g } = canvasMm(W, H, cell); drawShape(g, t.s, PAD, PAD, w, h);
    const cols = c.width, rows = c.height, px = r => r / cell;
    let win = filled(maskOf(c), cols, rows);
    win = grown(shrunk(win, cols, rows, px(SMOOTH_OUT)), cols, rows, px(SMOOTH_OUT));
    const outer = grown(win, cols, rows, px(FRAME));
    const safe = shrunk(win, cols, rows, px(2.5 * f));
    const O = { W, H, cols, rows, cell };
    let design = null;
    if (t.sm === "pattern") {
      const e = emote(t.pi) || emote("Snowflake"), s2 = size * (DENSITY[t.pd | 0] || DENSITY[1]), step = s2 * 1.32;
      const { c: pc, g: pg } = canvasMm(W, H, cell), cx = PAD + w / 2, cy = PAD + h / 2, spots = [];
      for (let j = -Math.ceil(h / step) - 1; j <= Math.ceil(h / step) + 1; j++) for (let i = -Math.ceil(w / step) - 1; i <= Math.ceil(w / step) + 1; i++) {
        const x = cx + (i + (j & 1 ? 0.5 : 0)) * step, y = cy + j * step * 0.9;
        drawEmoteIn(pg, e, x - s2 / 2, y - s2 / 2, s2, s2); spots.push([x / cell, y / cell]);
      }
      design = and(maskOf(pc), safe);
      // only whole icons: drop any that the edge cut through, so the pattern ends neatly. An icon can be
      // several pieces (a paw's toes), so each piece belongs to the nearest icon and goes with it.
      const raw = maskOf(pc), { lab, n } = label(raw, cols), sx = new Float64Array(n + 1), sy = new Float64Array(n + 1), cnt = new Float64Array(n + 1), out = new Uint8Array(n + 1);
      for (let i = 0; i < raw.length; i++) if (raw[i]) { const k = lab[i], x = i % cols; sx[k] += x; sy[k] += (i - x) / cols; cnt[k]++; if (!safe[i]) out[k] = 1; }
      const owner = new Int32Array(n + 1), cutSpot = new Uint8Array(spots.length);
      for (let k = 1; k <= n; k++) {
        if (!cnt[k]) continue; const x = sx[k] / cnt[k], y = sy[k] / cnt[k]; let best = 0, bd = Infinity;
        spots.forEach(([X, Y], s) => { const d = (X - x) ** 2 + (Y - y) ** 2; if (d < bd) { bd = d; best = s; } });
        owner[k] = best; if (out[k]) cutSpot[best] = 1;
      }
      for (let i = 0; i < design.length; i++) if (design[i] && cutSpot[owner[lab[i]]]) design[i] = 0;
    } else if (t.sm === "animal") {
      // one big animal, as large as fits inside the safe area
      const e = emote(t.a) || emote("Koala"), cx = PAD + w / 2, cy = PAD + h / 2;
      for (let s = Math.min(w, h) * 1.7; s > 8; s *= 0.96) {
        const { c: ac, g: ag } = canvasMm(W, H, cell); drawEmoteIn(ag, e, cx - s / 2, cy - s / 2, s, s);
        const m = maskOf(ac); let out = false;
        for (let i = 0; i < m.length; i++) if (m[i] && !safe[i]) { out = true; break; }
        if (!out) { design = m; break; }
      }
      if (!design) warn.push("The animal doesn't fit on this stencil. Try a bigger size.");
    } else if (t.sm === "logo") {
      const fit = t.logo ? fitLogo(O, safe, t.logo, null) : null;
      if (!fit || fit.size < 8) warn.push("The logo doesn't fit on this stencil. Try a bigger size.");
      else design = fit.m;
    } else {
      const lines = t.l.slice(0, 2).filter(l => l.x.trim()).map(l => ({ x: l.x.trim(), font: l.font }));
      if (lines.length) {
        const fit = fitWords(O, safe, lines);
        if (fit && fit.cap >= 3) { design = fit.m; if (fit.cap < 7) warn.push(`The words are small (${fit.cap.toFixed(1)} mm letters): icing sugar may blur them. Try fewer words or a bigger size.`); }
        else warn.push("The words don't fit on this stencil. Try a bigger size or fewer words.");
      }
    }
    let cut = design || new Uint8Array(outer.length);
    // cuts too narrow for icing sugar to fall through get widened
    const kept = grown(shrunk(cut, cols, rows, px(MIN_CUT / 2)), cols, rows, px(MIN_CUT / 2));
    let all = 0, lost = 0; for (let i = 0; i < cut.length; i++) if (cut[i]) { all++; if (!kept[i]) lost++; }
    if (all && lost / all > 0.08) cut = and(grown(cut, cols, rows, px(0.25)), win);
    const sheet = new Uint8Array(outer.length); for (let i = 0; i < sheet.length; i++) sheet[i] = outer[i] && !cut[i] ? 1 : 0;
    const bridges = bridge(sheet, cols, rows, px(BRIDGE), t.sm === "animal" || t.sm === "pattern" ? px(6 * f) : 0, t.sm === "pattern" ? 0 : px(5 * f));   // pattern icons are small: plain silhouettes
    for (let i = 0; i < cut.length; i++) cut[i] = outer[i] && !sheet[i] ? 1 : 0;
    const inside = shrunk(outer, cols, rows, px(RIM_W)), rim = new Uint8Array(outer.length);
    for (let i = 0; i < rim.length; i++) rim[i] = outer[i] && !inside[i] ? 1 : 0;
    const toXY = (u, v) => [u - W / 2, v - H / 2];     // flatMesh already counts v up from the bottom
    const flat = (mask, z0, z1) => Tags.flatMesh(toCanvas(mask, cols, rows), cell, toXY, z0, z1);
    const parts = { sheet: flat(sheet, 0, SHEET_T), rim: flat(rim, SHEET_T, SHEET_T + RIM_T) };
    let x0 = cols, x1 = 0, y0 = rows, y1 = 0;
    for (let i = 0; i < outer.length; i++) if (outer[i]) { const x = i % cols, y = (i - x) / cols; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (bridges && t.sm !== "pattern") warn.push(`${bridges} little bridge${bridges > 1 ? "s hold" : " holds"} the ${t.sm === "animal" ? "eyes and other little bits" : "middles of letters"} in place (like a stencil font).`);
    return { stencil: true, O: { m: outer, cols, rows, cell, W, H }, win, cut, parts, w: (x1 - x0 + 1) * cell, h: (y1 - y0 + 1) * cell, window: { w, h }, warn };
  }

  // ---- everything for one cookie: the masks (for the cookie picture) and the parts (for the 3D view and print files) ----
  function build(t, cell = 0.12) {
    if (t.k === "stencil") return buildStencil(t, cell);
    const O = outline(t, cell), { m, cols, rows } = O, px = r => r / cell, warn = [...O.warn];
    const Dout = distances(m, cols, rows, 1), Din = distances(m, cols, rows, 0);
    const band = r => { const o = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) o[i] = !m[i] && Dout[i] <= px(r) ? 1 : 0; return o; };
    const inner = r => { const o = new Uint8Array(m.length); for (let i = 0; i < m.length; i++) o[i] = m[i] && Din[i] > px(r) ? 1 : 0; return o; };
    const edge = band(EDGE_T), body = band(BODY_T), lip = band(LIP_W);
    let plate = null, design = null;
    const mode = stampMode(t);
    if (mode !== "none") {
      plate = inner(CLEAR);
      if (mode === "details") {
        // the animal's own holes (eyes, ears, wings…) stand up on the stamp
        const holes = filled(O.raw, cols, rows); for (let i = 0; i < holes.length; i++) holes[i] = holes[i] && !O.raw[i] ? 1 : 0;
        design = and(grown(holes, cols, rows, px(0.25)), inner(CLEAR + 1.4));
        if (!any(design)) { warn.push("This animal has no inside details, so its stamp is plain. Pick Words to add a name."); }
      } else if (t.k === "name") {
        const { c, g } = canvasMm(O.W, O.H, cell); O.draw(g, O.art.x, O.art.y);
        design = and(maskOf(c), inner(CLEAR + 0.8));
      } else {
        const ring = t.b && (t.k === "shape" || t.k === "logo");
        const lines = t.l.slice(0, t.k === "shape" ? 2 : 1).filter(l => l.x.trim());
        design = new Uint8Array(m.length);
        const f = Math.min(1, (SIZES[t.z] || 80) / 80), ri = RING_IN * f, rw = Math.max(0.9, RING_W * f);   // toppers: tighter margins
        if (ring) { const a = inner(CLEAR + ri), b = inner(CLEAR + ri + rw); for (let i = 0; i < m.length; i++) design[i] = a[i] && !b[i] ? 1 : 0; }
        if (t.k === "logo") {
          const line = lines[0] ? { x: lines[0].x.trim(), font: lines[0].font } : null;
          const fit = t.logo ? fitLogo(O, inner(CLEAR + (ring ? ri + rw + 2 * f : 2.2 * f)), t.logo, line) : null;
          if (!fit || fit.size < 6) warn.push("The logo doesn't fit on this stamp. Try a bigger size, a shorter line of words, or no border.");
          else {
            let lm = fit.m;
            // lines too fine to press in clearly: what survives rubbing off THIN mm each side
            const kept = grown(shrunk(lm, cols, rows, px(THIN)), cols, rows, px(THIN));
            let all = 0, lost = 0; for (let i = 0; i < lm.length; i++) if (lm[i]) { all++; if (!kept[i]) lost++; }
            if (t.lk) lm = and(grown(lm, cols, rows, px(0.3)), inner(CLEAR + 0.6));
            for (let i = 0; i < m.length; i++) design[i] |= lm[i];
            if (all && lost / all > 0.12) warn.push(t.lk ? "Your logo has some very fine lines. We've thickened them so they press in; we'll send you a proof before printing."
              : "Your logo has lines thinner than 0.8 mm that may not press into the dough. Turn on Thicken fine lines, or try a bigger size.");
            else if (line && fit.cap < 3.5) warn.push(`The words under the logo are small (${fit.cap.toFixed(1)} mm letters). Try fewer words or a bigger size.`);
          }
        } else if (lines.length) {
          const fit = fitWords(O, inner(CLEAR + (ring ? ri + rw + 2.2 * f : 2.6 * f)), lines.map(l => ({ x: l.x.trim(), font: l.font })));
          if (fit && fit.cap >= 2.5) { for (let i = 0; i < m.length; i++) design[i] |= fit.m[i]; if (fit.cap < MIN_CAP) warn.push(`The words are small (${fit.cap.toFixed(1)} mm letters) and may not show clearly. Try fewer words or a bigger size.`); }
          else warn.push("The words don't fit on this stamp. Try a bigger size or fewer words.");
        }
      }
    }
    // parts, centred on (0, 0). The cutter stands edge-down (as it's used); the stamp lies face-up, mirrored.
    const toXY = mirror => (u, v) => [mirror ? O.W / 2 - u : u - O.W / 2, v - O.H / 2];     // flatMesh already counts v up from the bottom
    // a mirrored part turns its triangles inside out: swap two corners of each so the faces still point outwards
    const flip = m => { if (m) for (let i = 0; i < m.tris.length; i += 3) { const k = m.tris[i + 1]; m.tris[i + 1] = m.tris[i + 2]; m.tris[i + 2] = k; } return m; };
    const flat = (mask, z0, z1, mirror) => { const m = Tags.flatMesh(toCanvas(mask, cols, rows), cell, toXY(mirror), z0, z1); return mirror ? flip(m) : m; };
    const parts = {
      edge: flat(edge, 0, EDGE_H), body: flat(body, EDGE_H, HEIGHT - LIP_T), lip: flat(lip, HEIGHT - LIP_T, HEIGHT),
      plate: plate ? flat(plate, 0, PLATE, true) : null,
      relief: design && any(design) ? flat(and(design, plate), PLATE, PLATE + RELIEF, true) : null,
    };
    // the cookie's real size (the outline's bounding box)
    let x0 = cols, x1 = 0, y0 = rows, y1 = 0;
    for (let i = 0; i < m.length; i++) if (m[i]) { const x = i % cols, y = (i - x) / cols; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return { O, Din, design, plate, parts, mode, w: (x1 - x0 + 1) * cell, h: (y1 - y0 + 1) * cell, outer: { w: O.W, h: O.H }, warn };
  }
  const stampMode = t => t.k === "logo" ? "words" : t.st === "none" ? "none" : t.st === "details" && t.k === "animal" ? "details" : t.k === "name" ? "words" : "words";
  const hasStamp = t => t.k === "logo" || (t.k !== "stencil" && t.st !== "none");

  // ---- prices ----
  const itemPrice = t => t.k === "stencil" ? (PRICES.stencil[t.z] || PRICES.stencil.M) + (t.sm === "logo" ? PRICES.stencilLogo : 0) : t.k === "logo" ? PRICES.logo[t.z] : (t.k === "name" ? PRICES.name : PRICES.cutter)[t.z] + (hasStamp(t) ? PRICES.stamp[t.z] : 0);
  function orderPrice(items) {
    const sum = items.reduce((s, t) => s + itemPrice(t), 0), off = items.length >= SET_AT ? sum * SET_OFF : 0;
    return { sum, off, total: sum - off };
  }

  // ---- codes (prototype: the design as JSON, base64url) ----
  const PREFIX = "RTK1-";
  function encode(design) {
    const bytes = new TextEncoder().encode(JSON.stringify(design));
    let s = ""; for (const b of bytes) s += String.fromCharCode(b);
    return PREFIX + btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function decode(text) {
    const m = String(text).match(/RTK1-([A-Za-z0-9_-]+)/); if (!m) throw new Error("Not a cookie cutter code");
    const s = atob(m[1].replace(/-/g, "+").replace(/_/g, "/")), bytes = Uint8Array.from(s, c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  return { PETG, SIZES, STENCIL_SIZES, SHEET_T, RIM_T, NAME_CAP, STICK, KINDS, KIND_HINTS, SHAPES, ANIMALS, STAMPS, MAX_CHARS, PRICES, SET_AT, SET_OFF, HEIGHT, PLATE, RELIEF, CLEAR,
    build, outline, drawShape, emote, drawEmoteIn, emoteBox, hasStamp, stampMode, itemPrice, orderPrice, encode, decode };
})();
