// Made by shopify-theme/gen-v2.mjs from customiser-v2: edit the files there, not this one.
// ---- beads.js ----
// RT3D name bead garlands (2026-12-01): big 3D-printed beads threaded on cotton rope, letter beads spelling a name with
// spacer beads ("baubles") between and at the ends. Researched in reports\Bead garland customiser research.md (an XXL bead
// garland reel, Etsy AU $57-$122 for a name). This file holds everything the designer and the print side share: sizes,
// bead shapes as closed meshes, colours, the theme presets, prices and the design codes (RTB1-), so the preview, the
// price and the code always agree.
// Beads in their own frame (mm): the rope runs along X through the middle, the letter faces +Z (the viewer), Y is up.
// Letter beads and the flat "charm" spacers (heart, star...) are coins: an outline in the XY plane, T thick, edges rounded,
// with the rope channel across them along X. Round spacers (ball, rondelle...) are lathed round the rope.
// Printing (for the Studio to come): coins face up (letter as a 1.2 mm modifier on the second filament = inlaid, a part on
// top = raised, a negative part = engraved; the rope channel a teardrop negative part along X); round spacers stand on end.
"use strict";

const Beads = (() => {
  const ear = typeof earcut === "function" ? earcut : (typeof require === "function" ? require("./earcut.js") : null);

  // ---------------- sizes ----------------
  // d: letter bead across, t: its thickness. Spacers are sized from d. HOLE fits 8-10 mm macramé cord (the rope we'd use).
  const SIZES = {
    S: { d: 50, t: 20, label: "Small", say: "5 cm letter beads" },
    M: { d: 65, t: 24, label: "Medium", say: "6.5 cm letter beads" },
    L: { d: 80, t: 28, label: "Large", say: "8 cm letter beads" },
    XL: { d: 120, t: 34, label: "XL", say: "12 cm letter beads" },   // 2026-12-07, the user's "XL version at 12cm"
  };
  const HOLE = 12, ROPE = 9, GAP = 1.5;          // rope hole and rope (mm), and the gap left between beads on the rope
  const SPACER = 0.62, SMALL = 0.7, CHARM = 0.8;  // a spacer ball is 62% of the letter bead, a small one 70% of that
  const TAIL = 260;                               // rope left past the beads at each end, for the knot and the hook (mm)

  // puck: the giant friendship-bracelet bead (2026-12-01, from a reel the user sent): round and extra thick, more rounded
  const LETTER_SHAPES = { round: "Round", puck: "Chunky", square: "Square", heart: "Heart" };
  const letterT = (shape, S) => shape === "puck" ? Math.round(S.d * 0.55) : S.t;      // a letter bead's thickness
  const LETTERING = {
    inlay: { label: "Inlaid", hint: "flush, in a second colour" },
    raised: { label: "Raised", hint: "stands out 1.2 mm" },
    sculpted: { label: "Sculpted", hint: "a rounded letter set in" },
    engraved: { label: "Engraved", hint: "cut in, one colour" },
  };
  // Sculpted letters are printed separately: a letter with a rounded top that presses into a groove cut in the bead,
  // sunk SUNK mm and standing PROUD mm above the face, with CLEAR mm round it to press in (glue if loose).
  const SCULPT = { SUNK: 2.5, PROUD: 1.6, DOME: 1.0, CLEAR: 0.25 };
  // Ends and rope cut down to the plain ones (the user, 2026-12-01): printed hanging loops (a ring on each end, printed in the
  // rope colour, see hangLoop) or the rope left untied; natural or white rope. ROPES: [name, colour, the loops' filament].
  // Older codes with tassels or knots, or another rope colour, open as loops or untied, on natural rope.
  const ENDS = { loop: "Hanging loops", untied: "Untied ends" };
  const OLD_ENDS = { tassel: "loop", knot: "untied" };
  const ROPES = [["Natural", "#e6d9bd", "Bone"], ["White", "#f1f0ea", "White"]];

  // The bead fonts: bold, chunky faces from code.js that still read on a bead (thin scripts don't)
  const FONT_KEYS = ["block", "poppins", "alfa", "rounded", "lilita", "paytone", "coiny", "chewy", "luckiest", "bungee", "ultra", "caprasimo", "righteous", "lobster", "pacifico", "marker", "creepster", "pirata", "graduate", "russo"];

  // PLA colours: Letter Studio's list (the same 49 the other RT3D designers offer), plus Walnut for wood-look lettering.
  const COLOURS = [
    ["White", "#eef1ec"], ["Soft White", "#f4f1ea"], ["Ivory", "#f3ecd9"], ["Bone", "#e6dcc8"], ["Cream", "#f2e6c4"], ["Oat", "#ddcfb4"], ["Sand", "#d3bd98"], ["Latte", "#b99b7c"], ["Caramel", "#b57d4a"], ["Terracotta", "#c46a4b"], ["Walnut", "#6b4630"],
    ["Light Grey", "#d5d8dc"], ["Grey", "#8b9097"], ["Charcoal", "#454950"], ["Black", "#1c1c1e"],
    ["Blush", "#f6dcd8"], ["Baby Pink", "#f7c9d4"], ["Pastel Rose", "#e8a6b6"], ["Dusty Pink", "#d59aa2"], ["Pink", "#ec4c8c"], ["Coral", "#f08a75"], ["Red", "#d42a1e"],
    ["Peach", "#f9d2b8"], ["Apricot", "#f6b98c"], ["Orange", "#f0781e"], ["Butter", "#f8e8a6"], ["Lemon", "#f7e06a"], ["Yellow", "#f3c623"], ["Mustard", "#d3a52c"],
    ["Mint", "#c6ead8"], ["Seafoam", "#a7dcc7"], ["Pistachio", "#cde2ad"], ["Sage", "#a9bb9c"], ["Eucalyptus", "#7fa18c"], ["Green", "#2c9a55"], ["Olive", "#7d7f43"],
    ["Ice Blue", "#d5ecf5"], ["Powder Blue", "#bcdcee"], ["Baby Blue", "#a2cdea"], ["Sky", "#7dbce8"], ["Aqua", "#7fd3d6"], ["Dusty Blue", "#8aa5c0"], ["Cornflower", "#6f93dc"], ["Blue", "#1f5fd1"], ["Navy", "#1f2f55"],
    ["Lilac", "#dccdf0"], ["Lavender", "#c0b0e6"], ["Mauve", "#b793ad"], ["Purple", "#6b3fc4"], ["Plum", "#6c3658"],
  ];
  const colourHex = n => (COLOURS.find(c => c[0] === n) || COLOURS[0])[1];
  const knownColour = n => COLOURS.some(c => c[0] === n);

  // ---------------- spacer beads ----------------
  // kind lathe = round round the rope; flat = a coin-shaped charm with the rope across it (like the letter beads)
  const SPACERS = {
    ball: { label: "Ball", kind: "lathe" }, rondelle: { label: "Rondelle", kind: "lathe" }, ribbed: { label: "Ribbed", kind: "lathe" },
    gem: { label: "Faceted", kind: "lathe" }, block: { label: "Cube", kind: "lathe" }, barrel: { label: "Barrel", kind: "lathe" },
    heart: { label: "Heart", kind: "flat" }, star: { label: "Star", kind: "flat" }, flower: { label: "Flower", kind: "flat" },
    cloud: { label: "Cloud", kind: "flat" }, balloon: { label: "Balloon", kind: "flat" }, tree: { label: "Tree", kind: "flat" },
    bauble: { label: "Bauble", kind: "flat" }, snowflake: { label: "Snowflake", kind: "flat" }, pumpkin: { label: "Pumpkin", kind: "lathe" },
    tube: { label: "Tube", kind: "lathe" },          // a chunky tube with a big hole (the friendship-bracelet look)
    // Christmas shapes (2026-12-10, from a garland reel the user sent): only made chunky, see DETAIL below
    cane: { label: "Candy cane", kind: "flat", only: "big" }, ginger: { label: "Gingerbread", kind: "flat", only: "big" },
  };
  // Chunky beads (2026-12-10, ".c"): any flat shape as tall and as thick as the letter beads. These have details inlaid in a
  // second colour: [the bead's usual colour, the details' usual colour]. Their drawings are in DETAILS.
  const DETAIL = { cane: ["White", "Red"], ginger: ["Caramel", "White"], tree: ["Green", "Red"] };
  // a token is "shape.Colour", "shape.Colour.s" (small) or, for the flat charms, "shape.Colour.p": the icon on a bead the
  // same shape, size and colour as the letter beads (2026-12-07, the friendship-bracelet reels where the heart and star
  // beads match the letter pucks); bad parts fall back to a white ball
  function parseToken(t) {
    const [s, c, z, k] = String(t || "").split(".");
    const shape = SPACERS[s] ? s : "ball", flat = SPACERS[shape].kind === "flat", big = flat && (z === "c" || SPACERS[shape].only === "big");
    const p = { s: shape, c: knownColour(c) ? c : "White", small: !big && z === "s", face: !big && z === "p" && flat, big };
    if (big) p.k = knownColour(k) ? k : (DETAIL[shape] || [])[1] || "White";
    return p;
  }
  const token = b => `${b.s}.${b.c}${b.big ? `.c${DETAIL[b.s] ? "." + (knownColour(b.k) ? b.k : DETAIL[b.s][1]) : ""}` : b.face && SPACERS[b.s] && SPACERS[b.s].kind === "flat" ? ".p" : b.small ? ".s" : ""}`;
  // a parsed token as a bead in the garland: an icon bead is a letter bead (its body the letter beads' colour, the icon in
  // the token's colour) whose "letter" is "@" and the shape's name
  const beadOf = (p, body) => p.face ? { letter: true, face: true, ch: "@" + p.s, s: p.s, c: body, k: p.c, tc: p.c } : p;
  // does this character share the garland's letter size? (everything but pictures like a heart or a star)
  const sized = ch => ch !== " " && !/\p{So}|\p{Extended_Pictographic}|\uFE0F/u.test(ch);
  const isIcon = ch => typeof ch === "string" && ch[0] === "@" && !!SPACERS[ch.slice(1)];

  // ---------------- themes ----------------
  // Picking a theme sets everything but the words. sample: the words shown on its tile.
  const P = (group, label, sample, o) => ({ group, label, sample, ...o });
  const PRESETS = {
    natural: P("Everyday", "Natural", "AVA", { f: "poppins", s: "round", m: "inlay", c: ["White"], k: "Walnut", b: ["ball.Latte"], e: ["ball.White", "rondelle.Latte", "ball.White", "ball.Latte.s"], g: ["ball.Latte.s", "ball.Latte.s"], r: "Natural", t: "loop" }),
    mono: P("Everyday", "Black and white", "HOME", { f: "block", s: "round", m: "inlay", c: ["White"], k: "Black", b: ["ball.Black.s"], e: ["ball.White", "ball.Black", "ball.White.s", "ball.Black.s"], g: ["ball.Black.s", "ball.White.s", "ball.Black.s"], r: "White", t: "loop" }),
    bracelet: P("Everyday", "Friendship bracelet", "PAYTON", { f: "rounded", s: "puck", m: "sculpted", c: ["White"], k: "Pastel Rose", b: [], e: ["tube.Pastel Rose", "flower.Pastel Rose.p", "tube.Yellow", "ball.White"], g: ["heart.Pastel Rose.p"], r: "White", t: "untied" }),
    boho: P("Everyday", "Boho", "LUNA", { f: "caprasimo", s: "round", m: "inlay", c: ["Oat", "Sand"], k: "Terracotta", b: ["rondelle.Terracotta.s"], e: ["ball.Sand", "ribbed.Terracotta", "ball.Oat", "rondelle.Mustard.s"], g: ["ball.Terracotta.s", "ball.Terracotta.s"], r: "Natural", t: "loop" }),
    babygirl: P("Baby", "Baby girl", "ISLA", { f: "coiny", s: "round", m: "inlay", c: ["White"], k: "Pastel Rose", b: ["ball.Baby Pink"], e: ["ball.Blush", "heart.Pastel Rose", "ball.Blush", "ball.White.s"], g: ["heart.Baby Pink.s"], r: "White", t: "loop" }),
    babyboy: P("Baby", "Baby boy", "NOAH", { f: "coiny", s: "round", m: "inlay", c: ["White"], k: "Dusty Blue", b: ["ball.Baby Blue"], e: ["ball.Powder Blue", "cloud.White", "ball.Baby Blue", "star.Butter.s"], g: ["star.Butter.s"], r: "White", t: "loop" }),
    neutral: P("Baby", "Soft neutral", "OLIVE", { f: "rounded", s: "round", m: "inlay", c: ["Ivory"], k: "Sage", b: ["ball.Sage.s"], e: ["ball.Oat", "rondelle.Sage", "ball.Ivory", "star.Oat.s"], g: ["ball.Oat.s", "ball.Oat.s"], r: "Natural", t: "loop" }),
    christening: P("Baby", "Christening", "BLESSED", { f: "lobster", s: "round", m: "raised", c: ["White"], k: "Mustard", b: ["ball.Ivory.s"], e: ["gem.White", "ball.Ivory", "star.Mustard.s"], g: ["star.Mustard.s"], r: "White", t: "loop" }),
    rainbow: P("Baby", "Pastel rainbow", "HELLO", { f: "lilita", s: "round", m: "inlay", c: ["Pastel Rose", "Peach", "Butter", "Mint", "Baby Blue", "Lavender"], k: "White", b: ["ball.White.s"], e: ["ball.Lavender", "ball.Baby Blue", "ball.Mint", "cloud.White"], g: ["cloud.White.s"], r: "White", t: "loop" }),
    party: P("Birthday", "Party brights", "HAPPY BIRTHDAY", { f: "luckiest", s: "round", m: "raised", c: ["Red", "Orange", "Yellow", "Green", "Blue", "Purple"], k: "White", b: ["ball.White.s"], e: ["balloon.Red", "balloon.Yellow", "balloon.Blue"], g: ["star.Yellow.s"], r: "White", t: "loop" }),
    pastelparty: P("Birthday", "Pastel party", "PARTY", { f: "chewy", s: "round", m: "inlay", c: ["White"], k: "Pink", b: ["rondelle.Lilac", "rondelle.Mint"], e: ["ball.Butter", "balloon.Baby Pink", "balloon.Lilac", "balloon.Mint"], g: ["star.Butter.s"], r: "White", t: "loop" }),
    milestone: P("Birthday", "Milestone black and gold", "30", { f: "alfa", s: "round", m: "raised", c: ["Black"], k: "Mustard", b: ["gem.Mustard.s"], e: ["gem.Black", "gem.Mustard", "star.Mustard"], g: ["star.Mustard.s"], r: "White", t: "loop" }),
    christmas: P("Christmas and seasons", "Christmas classic", "MERRY XMAS", { f: "lobster", s: "round", m: "inlay", c: ["White"], k: "Red", b: ["ribbed.Red.s"], e: ["ball.Green", "bauble.Red", "ball.White", "tree.Green"], g: ["star.Mustard.s"], r: "Natural", t: "loop" }),
    gingerbread: P("Christmas and seasons", "Gingerbread Christmas", "JOLLY", { f: "coiny", s: "puck", m: "inlay", c: ["Red", "Green"], k: "White", b: ["ball.Oat.s"], e: ["ginger.Caramel.c.White", "ball.Oat.s", "tree.Green.c.Red", "ball.Oat.s", "cane.White.c.Red", "ball.Oat.s"], g: ["ball.Oat.s", "star.Mustard.c", "ball.Oat.s"], r: "Natural", t: "loop" }),
    scandi: P("Christmas and seasons", "Scandi Christmas", "NOEL", { f: "poppins", s: "round", m: "inlay", c: ["White"], k: "Red", b: ["ball.Oat.s"], e: ["ball.White", "snowflake.White", "ball.Oat", "rondelle.Red.s"], g: ["star.White.s"], r: "Natural", t: "loop" }),
    aussie: P("Christmas and seasons", "Aussie summer Christmas", "SUMMER XMAS", { f: "luckiest", s: "round", m: "raised", c: ["Aqua", "Coral"], k: "White", b: ["ball.Butter.s"], e: ["star.Yellow", "ball.Sky", "tree.Green", "ball.Coral"], g: ["star.Yellow.s"], r: "White", t: "loop" }),
    easter: P("Christmas and seasons", "Easter pastels", "HOPPY EASTER", { f: "chewy", s: "round", m: "inlay", c: ["White"], k: "Lavender", b: ["rondelle.Butter.s"], e: ["rondelle.Lilac", "flower.Baby Pink", "rondelle.Mint", "rondelle.Butter"], g: ["flower.Butter.s"], r: "White", t: "loop" }),
    halloween: P("Christmas and seasons", "Halloween", "BOO", { f: "creepster", s: "round", m: "inlay", c: ["Black"], k: "Orange", b: ["pumpkin.Orange.s"], e: ["ball.Purple", "pumpkin.Orange", "ball.Black", "star.Lemon.s"], g: ["ball.Purple.s"], r: "White", t: "loop" }),
    love: P("Christmas and seasons", "Love hearts", "LOVE", { f: "lobster", s: "heart", m: "inlay", c: ["White"], k: "Red", b: ["ball.Blush.s"], e: ["heart.Red", "ball.Blush", "heart.Pastel Rose.s"], g: ["heart.Red.s"], r: "White", t: "loop" }),
    mum: P("Christmas and seasons", "Mother's Day", "MUM", { f: "pacifico", s: "round", m: "inlay", c: ["Blush"], k: "Plum", b: ["flower.Lilac.s"], e: ["ball.Lilac", "flower.Pastel Rose", "ball.Blush"], g: ["flower.Lilac.s"], r: "Natural", t: "loop" }),
  };
  const DEFAULT_PRESET = "natural";

  // ---------------- prices and weights ----------------
  // Placeholder prices (AUD incl. GST, Pongo's guess from the research: Etsy AU name garlands $57-$84). A garland is the
  // rope (base) plus each bead and the hanging loops; totals round up to the next .95. The user sets the real ones.
  // Chunky letter beads use about half as much plastic again, and sculpted letters are an extra piece to print and fit.
  const PRICES = { S: { base: 12.95, letter: 5.45, spacer: 0.95 }, M: { base: 14.95, letter: 6.95, spacer: 1.25 }, L: { base: 17.95, letter: 8.95, spacer: 1.65 },
    XL: { base: 21.95, letter: 13.95, spacer: 2.45 } };   // XL (2026-12-07): a placeholder, about 2.5x the plastic of Large
  // 2026-12-07, the user's "take all the extra charges off for variations": chunky, sculpted and hanging loops cost nothing extra
  // (they were puck 1.5, sculpted 1.0 a letter, loops 2.0 the pair)
  const EXTRA = { puck: 0, sculpted: 0, loops: 0 };   // per letter, on top of the size's letter price; loops: the pair
  // On sale 2026-12-04: the user's call, "drop them 5%" (after printing the test garlands), so every garland is the
  // placeholder sum less 5%, then rounded up to .95. The store sells each price as its own version (SKU RTB-<cents>).
  const DROP = 0.905;   // 0.95 until 2026-12-11: about 5% less again, the user's yes (filament at $12 a roll)
  const up95 = v => Math.ceil(v + 0.05) - 0.05;
  function price(it) {
    const q = PRICES[it.z] || PRICES.M, seq = sequence(it);
    // an icon bead (the charm on a letter bead) costs the same as the spacer it replaces: no extra charge (2026-12-07)
    // icon beads and chunky beads are as big as letters, but cost the same as any spacer (the user: no extra charges for variations)
    const letters = seq.filter(b => b.letter && !b.face).length, spacers = seq.length - letters;
    const each = q.letter + (it.s === "puck" ? EXTRA.puck : 0) + (it.m === "sculpted" ? EXTRA.sculpted : 0);
    return Math.round(up95(DROP * (q.base + letters * each + spacers * q.spacer + (it.t === "loop" ? EXTRA.loops : 0))) * 100) / 100;
  }
  const sku = it => `RTB-${Math.round(price(it) * 100)}`;
  const MAX_CHARS = 24, MAX_SLOTS = 4, MAX_ENDS = 6;

  // ---------------- the bead sequence ----------------
  // An item (one garland): { x: words, f: font, z: size, s: letter shape, m: lettering, c: [letter bead colours, used in
  // turn], k: letter colour, b: [tokens between letters], e: [tokens at each end, from the letters out], g: [tokens for a
  // space], r: rope, t: ends, o: { index: token or letter bead colour } (beads changed one at a time), p: theme }
  function sequence(it) {
    const out = [], chars = [...String(it.x || "").trim()], word = [...new Set(chars.filter(sized))].sort().join("");   // word: every letter here, so they share one size
    const body = (it.c && it.c.length ? it.c : ["White"])[0];
    const ends = (it.e || []).map(t => beadOf(parseToken(t), body));
    for (let i = ends.length - 1; i >= 0; i--) out.push({ ...ends[i], end: true });
    let li = 0;
    chars.forEach((ch, i) => {
      if (ch === " ") { if (chars[i - 1] !== " ") for (const t of it.g || []) out.push({ ...beadOf(parseToken(t), body), gap: true }); return; }
      if (i > 0 && chars[i - 1] !== " ") for (const t of it.b || []) out.push(beadOf(parseToken(t), body));
      const cs = it.c && it.c.length ? it.c : ["White"];
      out.push({ letter: true, ch, word, c: cs[li % cs.length], k: it.k || "Black" }); li++;
    });
    for (const t of ends) out.push({ ...t, end: true });
    // one-at-a-time changes, by position
    const o = it.o || {};
    out.forEach((b, i) => {
      if (!(i in o)) return;
      if (b.letter && !b.face) { if (knownColour(o[i])) b.c = o[i]; b.custom = true; return; }
      const nb = beadOf(parseToken(o[i]), body); for (const k of ["letter", "face", "ch", "word", "k", "tc", "small", "big"]) delete b[k];
      Object.assign(b, nb); b.custom = true;
    });
    return out;
  }

  // ---------------- outlines (unit size, centred, anticlockwise) ----------------
  const N = 120;
  const polar = f => Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2, r = f(a); return [r * Math.cos(a), r * Math.sin(a)]; });
  // the farthest exit of a ray from the middle through a union of circles [cx, cy, r] (star-shaped unions only)
  const circles = list => polar(a => {
    const ux = Math.cos(a), uy = Math.sin(a); let best = 0.05;
    for (const [cx, cy, r] of list) { const b = ux * cx + uy * cy, disc = b * b - (cx * cx + cy * cy - r * r); if (disc >= 0) best = Math.max(best, b + Math.sqrt(disc)); }
    return best;
  });
  const angDist = (a, b) => { let d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; };
  const bump = (d, w) => Math.exp(-(d / w) * (d / w));
  const OUTLINES = {
    round: () => polar(() => 1),
    puck: () => polar(() => 1),
    square: () => polar(a => 0.92 / Math.pow(Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5, 1 / 5)),
    heart: () => {
      const pts = [];
      for (let i = 0; i < N; i++) {
        const t = -i / N * Math.PI * 2;               // clockwise in t = anticlockwise on screen (y up)
        pts.push([16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5]);
      }
      return pts.reverse();
    },
    star: () => polar(a => 0.56 + 0.44 * ((1 + Math.cos(5 * (a - Math.PI / 2))) / 2) ** 1.7),
    flower: () => polar(a => 0.72 + 0.28 * Math.abs(Math.cos(3 * a)) ** 0.7),
    cloud: () => circles([[-0.5, -0.12, 0.42], [0.5, -0.12, 0.42], [-0.14, 0.16, 0.5], [0.3, 0.2, 0.4], [0, -0.2, 0.42]]),
    balloon: () => circles([[0, 0.1, 0.78], [0, -0.5, 0.42], [0, -0.82, 0.14]]),
    bauble: () => circles([[0, -0.1, 0.86], [0, 0.78, 0.2]]),
    tree: () => polar(a => {
      // three tiers and a trunk, as rays through the tiers' sides
      const x = Math.cos(a), y = Math.sin(a); let best = 0.1;
      for (const [top, base, half] of [[1, 0.25, 0.42], [0.62, -0.25, 0.62], [0.25, -0.72, 0.82]]) {
        // the triangle (0, top), (±half, base): where does the ray leave it?
        for (let r = 1.2; r > 0; r -= 0.01) { const px = x * r, py = y * r; if (py <= top && py >= base && Math.abs(px) <= half * (top - py) / (top - base)) { best = Math.max(best, r); break; } }
      }
      for (let r = 1.2; r > 0; r -= 0.01) { const px = x * r, py = y * r; if (py >= -1 && py <= -0.7 && Math.abs(px) <= 0.16) { best = Math.max(best, r); break; } }
      return best;
    }),
    snowflake: () => polar(a => {
      let arm = 0, twig = 0;
      for (let k = 0; k < 6; k++) { const d = angDist(a, Math.PI / 2 + k * Math.PI / 3); arm = Math.max(arm, bump(d, 0.16)); twig = Math.max(twig, bump(d - 0.32, 0.08), bump(d + 0.32, 0.08)); }
      return 0.42 + 0.58 * arm + 0.2 * twig;
    }),
  };
  // Shapes drawn as fat lines and circles (y = 0 is the rope, so each has plenty of solid either side of it: the rope hole
  // is 12 mm, and it goes through the cane's stem AND its hook, and along the gingerbread's arms)
  const seg = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - ax - t * dx, y - ay - t * dy); };
  const CANE = { x: 0.46, cy: 0.12, r: 0.46, half: 0.25, foot: -0.85, tip: -0.28 };
  OUTLINES.cane = () => smoothOutline((x, y) => {
    const C = CANE, arc = y >= C.cy ? Math.abs(Math.hypot(x, y - C.cy) - C.r) : Infinity;
    return Math.min(arc, seg(x, y, C.x, C.cy, C.x, C.foot), seg(x, y, -C.x, C.cy, -C.x, C.tip)) < C.half;
  }, 0.02, 240);
  // the gingerbread man (redrawn 2026-12-10: the first two looked like teddy bears): tapered limbs, radius r0 at a to r1 at b
  const limb = (x, y, ax, ay, r0, bx, by, r1) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - ax - t * dx, y - ay - t * dy) < r0 + (r1 - r0) * t; };
  // The rope hole runs along his arms, so at the small size they have to be fatter (gingerS).
  const gingerMan = arm => () => smoothOutline((x, y) => { const u = Math.abs(x);
    return Math.hypot(u / 1.04, y - 0.69) < 0.42 || limb(u, y, 0, 0, arm, 0.68, 0, arm + 0.005) || limb(u, y, 0, 0, 0.31, 0, -0.34, 0.34) || limb(u, y, 0.17, -0.36, 0.22, 0.385, -0.94, 0.245); }, 0.02, 240);
  OUTLINES.ginger = gingerMan(0.315); OUTLINES.gingerS = gingerMan(0.37);
  // the chunky tree's own outline: fatter tiers, with the rope through the middle of the middle one (the rope hole would
  // nearly cut through the charm tree's tier at the small size)
  OUTLINES.bigtree = () => smoothOutline((x, y) => { const u = Math.abs(x);
    return (y >= -1 && y <= -0.7 && u <= 0.2) || [[1.06, 0.36, 0.54], [0.8, -0.34, 0.78], [0.2, -0.8, 0.95]].some(([top, base, half]) => y <= top && y >= base && u <= half * (top - y) / (top - base)); }, 0.03, 240);
  const bigName = (name, size) => name === "tree" ? "bigtree" : name === "ginger" && size === "S" ? "gingerS" : name;    // a chunky bead's outline
  const bigEdge = name => name === "ginger" ? 0.04 : 0.055;      // how round its edges are (× the bead's size)
  const PIPE = { in: 0.025, w: 0.023 };                          // a line of icing along the edge of the face (× the bead's size)
  // the details, in the outlines' own units: dots [x, y, r] and lines { pts, w }
  const along = (f, n = 14) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  const DETAILS = {
    cane: () => {
      // slanted stripes, evenly spaced along the middle of the cane from its foot, round the hook, to its tip
      const C = CANE, stem = C.cy - C.foot, bend = Math.PI * C.r, total = stem + bend + C.cy - C.tip, n = 8, lines = [];
      for (let i = 0; i < n; i++) {
        const s = (i + 0.5) / n * total; let x, y, dir;                    // the point, and which way the cane runs there
        if (s < stem) { x = C.x; y = C.foot + s; dir = Math.PI / 2; }
        else if (s < stem + bend) { const q = (s - stem) / C.r; x = C.r * Math.cos(q); y = C.cy + C.r * Math.sin(q); dir = q + Math.PI / 2; }
        else { x = -C.x; y = C.cy - (s - stem - bend); dir = Math.PI * 1.5; }
        const d = dir + Math.PI / 2 - 0.5, h = C.half * 1.3;
        lines.push({ pts: [[x - h * Math.cos(d), y - h * Math.sin(d)], [x + h * Math.cos(d), y + h * Math.sin(d)]], w: 0.15, butt: true });
      }
      return { dots: [], lines };
    },
    ginger: () => ({
      dots: [[-0.135, 0.765, 0.06], [0.135, 0.765, 0.06], [0, 0.12, 0.068], [0, -0.1, 0.068], [0, -0.32, 0.068]],
      lines: [{ pts: along(t => [-0.17 + 0.34 * t, 0.62 - 0.1 * Math.sin(Math.PI * t)]), w: 0.055 }],
      pipe: true,
    }),
    tree: () => ({
      // two swags of tinsel and some baubles
      dots: [[0, 0.62, 0.085], [-0.24, 0.0, 0.085], [0.04, 0.1, 0.085], [0.32, -0.02, 0.085], [-0.46, -0.58, 0.09], [0, -0.5, 0.09], [0.46, -0.56, 0.09]],
      lines: [{ pts: along(t => [-0.34 + 0.68 * t, 0.4 - 0.08 * Math.sin(Math.PI * t) + 0.05 * t]), w: 0.065 }, { pts: along(t => [-0.62 + 1.24 * t, -0.2 - 0.12 * Math.sin(Math.PI * t) + 0.05 * t]), w: 0.065 }],
    }),
  };
  // a shape's details in unit() coordinates, or null
  const detailCache = new Map();
  function details(name) {
    if (!DETAILS[name]) return null;
    if (!detailCache.has(name)) {
      unit(bigName(name)); const k = 1 / unitScale.get(bigName(name)), d = DETAILS[name]();
      detailCache.set(name, { pipe: d.pipe, dots: d.dots.map(q => q.map(v => v * k)), lines: d.lines.map(l => ({ ...l, w: l.w * k, pts: l.pts.map(([x, y]) => [x * k, y * k]) })) });
    }
    return detailCache.get(name);
  }
  // scaled so the widest point is 1, and stretched to fit (w, h) at most
  const unitCache = new Map(), unitScale = new Map();
  function unit(name) {
    if (!unitCache.has(name)) {
      const p = OUTLINES[name]();
      let m = 0, a2 = 0; for (const [x, y] of p) m = Math.max(m, Math.hypot(x, y));
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) a2 += p[j][0] * p[i][1] - p[i][0] * p[j][1];
      const q = p.map(([x, y]) => [x / m, y / m]); unitScale.set(name, m);
      unitCache.set(name, a2 < 0 ? q.reverse() : q);            // always anticlockwise
    }
    return unitCache.get(name);
  }

  // a chunky bead's picture (SVG insides, for a px square), shared by the designer and Bead Studio
  function bigSvg(b, px, line) {
    const u = unit(bigName(b.s)); let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of u) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const k = (px - 2) / Math.max(x1 - x0, y1 - y0), cx = px / 2 - (x0 + x1) / 2 * k, cy = px / 2 + (y0 + y1) / 2 * k, d = DETAIL[b.s] && details(b.s), ink = colourHex(b.k);
    const path = pts => "M" + pts.map(([x, y]) => `${(cx + x * k).toFixed(1)} ${(cy - y * k).toFixed(1)}`).join("L");
    let s = `<path d="${path(u)}Z" fill="${colourHex(b.c)}" ${line}/>`;
    if (d) {
      const H = Math.max(x1 - x0, y1 - y0);
      if (d.pipe) s += `<path d="${path(inset(u, (bigEdge(b.s) + PIPE.in) * H))}Z" fill="none" stroke="${ink}" stroke-width="${(PIPE.w * H * k).toFixed(2)}" stroke-linejoin="round"/>`;
      for (const l of d.lines) { const q = l.butt ? l.pts.map((p, i) => { const o = l.pts[1 - i], t = 0.14; return [p[0] + (o[0] - p[0]) * t, p[1] + (o[1] - p[1]) * t]; }) : l.pts; s += `<path d="${path(q)}" fill="none" stroke="${ink}" stroke-width="${(l.w * k).toFixed(2)}" stroke-linecap="${l.butt ? "butt" : "round"}" stroke-linejoin="round"/>`; }
      for (const [x, y, r] of d.dots) s += `<circle cx="${(cx + x * k).toFixed(1)}" cy="${(cy - y * k).toFixed(1)}" r="${(r * k).toFixed(2)}" fill="${ink}"/>`;
    }
    return s;
  }

  // ---------------- meshes { verts: [], tris: [] } ----------------
  const newMesh = () => ({ verts: [], tris: [] });
  function ring(m, pts, z) { const base = m.verts.length / 3; for (const [x, y] of pts) m.verts.push(x, y, z); return pts.map((_, i) => base + i); }
  function cap(m, pts, idx, up) {
    const flat = []; for (const p of pts) flat.push(p[0], p[1]);
    const t = ear(flat);
    for (let i = 0; i < t.length; i += 3) {
      const a = t[i], b = t[i + 1], c = t[i + 2];
      const ar = (flat[2 * b] - flat[2 * a]) * (flat[2 * c + 1] - flat[2 * a + 1]) - (flat[2 * c] - flat[2 * a]) * (flat[2 * b + 1] - flat[2 * a + 1]);
      if ((ar >= 0) === up) m.tris.push(idx[a], idx[b], idx[c]); else m.tris.push(idx[a], idx[c], idx[b]);
    }
  }
  function wall(m, lo, hi) { const n = lo.length; for (let j = 0; j < n; j++) { const k = (j + 1) % n; m.tris.push(lo[j], lo[k], hi[k], lo[j], hi[k], hi[j]); } }

  // ---- smoothing an outline (2026-12-01) ----
  // The rounded edge is made by moving the outline inward, level by level. Where the outline has a sharp notch (a heart's
  // dip, a star's or flower's inner corners) or a sharp point, the moved copies folded over themselves and the beads
  // looked scuffed (the user's photo of the Love hearts). So every flat outline is first rounded to at least radius `r`
  // in both directions (a morphological closing, then an opening, on a fine grid with exact distance maps), then
  // resampled evenly. Moving it inward by up to r then always gives a clean, smaller copy.
  function edt(mask, w, h) {                          // for every cell, the distance (cells) to the nearest cell set in mask
    const INF = 1e20, n = Math.max(w, h), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    const g = new Float64Array(w * h); for (let i = 0; i < g.length; i++) g[i] = mask[i] ? 0 : INF;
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
    for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) f[y] = g[y * w + x]; pass(h); for (let y = 0; y < h; y++) g[y * w + x] = d[y]; }
    for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) f[x] = g[y * w + x]; pass(w); for (let x = 0; x < w; x++) g[y * w + x] = Math.sqrt(d[x]); }
    return g;
  }
  function smoothOutline(pts, r, count = 160) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const fn = typeof pts === "function" ? pts : null;             // or a test (x, y) => is it inside? (within ±1.2)
    if (fn) { x0 = y0 = -1.2; x1 = y1 = 1.2; }
    else for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const cell = Math.max(x1 - x0, y1 - y0) / 360, pad = r * 2 + cell * 4;
    const ox = x0 - pad, oy = y0 - pad, w = Math.ceil((x1 - x0 + 2 * pad) / cell), h = Math.ceil((y1 - y0 + 2 * pad) / cell);
    const inside = new Uint8Array(w * h), R = r / cell;
    for (let j = 0; j < h; j++) {                   // fill row by row (even-odd crossings)
      const y = oy + (j + 0.5) * cell, xs = [];
      if (fn) { for (let i = 0; i < w; i++) if (fn(ox + (i + 0.5) * cell, y)) inside[j * w + i] = 1; continue; }
      for (let i = 0, k = pts.length - 1; i < pts.length; k = i++) {
        const [ax, ay] = pts[k], [bx, by] = pts[i];
        if ((ay > y) !== (by > y)) xs.push(ax + (y - ay) / (by - ay) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let q = 0; q + 1 < xs.length; q += 2) for (let i = Math.max(0, Math.ceil((xs[q] - ox) / cell - 0.5)); i <= Math.min(w - 1, Math.floor((xs[q + 1] - ox) / cell - 0.5)); i++) inside[j * w + i] = 1;
    }
    const not = m => m.map(v => v ? 0 : 1);
    // closing: grow by R, shrink by R (fills notches); opening: shrink by R, grow by R (rounds points)
    const dOut = edt(inside, w, h), grown = dOut.map(d => d <= R ? 1 : 0);
    const closed = edt(not(grown), w, h).map(d => d > R ? 1 : 0);
    const core = edt(not(closed), w, h).map(d => d > R ? 1 : 0);
    const field = edt(core, w, h).map(d => R - d);    // > 0 inside the final shape, smooth across its edge
    // trace field = 0 (marching squares), keep the longest loop
    const val = (i, j) => field[j * w + i];
    const key = (i, j, side) => (j * w + i) * 2 + side; // side 0: the edge from (i,j) to (i+1,j); 1: to (i,j+1)
    const pt = k => { const side = k & 1, n = k >> 1, i = n % w, j = (n - i) / w, a = val(i, j), b = side ? val(i, j + 1) : val(i + 1, j), t = a / (a - b);
      return side ? [ox + (i + 0.5) * cell, oy + (j + 0.5 + t) * cell] : [ox + (i + 0.5 + t) * cell, oy + (j + 0.5) * cell]; };
    const next = new Map();
    for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
      const a = val(i, j) > 0, b = val(i + 1, j) > 0, c = val(i + 1, j + 1) > 0, d = val(i, j + 1) > 0;
      const m = (a ? 1 : 0) | (b ? 2 : 0) | (c ? 4 : 0) | (d ? 8 : 0);
      if (m === 0 || m === 15) continue;
      const Bt = key(i, j, 0), Rt = key(i + 1, j, 1), T = key(i, j + 1, 0), L = key(i, j, 1);
      // solid on the left of each segment, so the loop runs anticlockwise
      const seg = { 1: [[Bt, L]], 2: [[Rt, Bt]], 3: [[Rt, L]], 4: [[T, Rt]], 6: [[T, Bt]], 7: [[T, L]], 8: [[L, T]], 9: [[Bt, T]], 11: [[Rt, T]], 12: [[L, Rt]], 13: [[Bt, Rt]], 14: [[L, Bt]], 5: [[Bt, L], [T, Rt]], 10: [[Rt, Bt], [L, T]] }[m];
      for (const [from, to] of seg) next.set(from, to);
    }
    let best = [];
    for (const start of [...next.keys()]) {
      if (!next.has(start)) continue;
      const loop = []; let k = start;
      while (next.has(k)) { const to = next.get(k); next.delete(k); loop.push(pt(k)); k = to; }
      if (loop.length > best.length) best = loop;
    }
    if (best.length < 8) return pts;
    // resample evenly by length
    const len = [0]; for (let i = 1; i <= best.length; i++) { const p = best[i - 1], q = best[i % best.length]; len.push(len[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
    const total = len[len.length - 1], out = []; let s = 0;
    for (let n = 0; n < count; n++) {
      const at = n / count * total; while (len[s + 1] < at) s++;
      const p = best[s], q = best[(s + 1) % best.length], t = (at - len[s]) / ((len[s + 1] - len[s]) || 1);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
    let a2 = 0; for (let i = 0, j = out.length - 1; i < out.length; j = i++) a2 += out[j][0] * out[i][1] - out[i][0] * out[j][1];
    return a2 < 0 ? out.reverse() : out;
  }
  // the outline moved inward by s (along each point's normal: clean because the outline is smoothed to radius > s)
  function inset(pts, s) {
    if (!s) return pts;
    const n = pts.length;
    return pts.map((p, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
      return [p[0] - ty / l * s, p[1] + tx / l * s];      // left of the direction of travel = inside (anticlockwise)
    });
  }

  // A coin: the outline (mm, anticlockwise, smoothed to radius > e) from z = 0 to t, its edges rounded by `e`.
  // The bottom edge (z = 0 is the bed side) is printable (2026-12-01, the user's photo of a green tree's underside: the
  // full quarter-round started almost flat at the bed and printed as rough, drooping rings). Below the 45° point of the
  // round it's a straight 45° bevel to the bed, so nothing overhangs more than 45°; the top edge stays fully round.
  // bevelTop: the bevel on the top edge instead (z = t, the face): for letter beads that print face down (faceDown).
  const BEVEL = 1 - Math.SQRT1_2;                                // the round's 45° point, as a fraction of e (in and up)
  function coin(outline, t, e, bevelTop = false) {
    const m = newMesh(), steps = 7, top = [], bottom = [0];
    for (let i = 0; i <= steps; i++) top.push(e * (1 - Math.cos(i / steps * Math.PI / 2)));        // more levels near the faces
    for (let i = 0; i <= 5; i++) bottom.push(e * (1 + Math.sin(-Math.PI / 4 + i / 5 * Math.PI / 4)));  // 45° point up to the side
    const zs = [...bottom, ...top.slice().reverse().map(z => t - z)];
    const shrink = z => {
      if (z < e * BEVEL) return e * BEVEL * 2 - z;               // the bevel
      const d = Math.min(z, t - z); if (d >= e) return 0; const q = (e - d) / e; return e * (1 - Math.sqrt(Math.max(0, 1 - q * q)));
    };
    const ptsAt = z => inset(outline, shrink(z));
    const rings = zs.map(z => ring(m, ptsAt(z), z));
    for (let i = 0; i + 1 < rings.length; i++) wall(m, rings[i], rings[i + 1]);
    const first = zs[0], last = zs[zs.length - 1];
    cap(m, ptsAt(first), rings[0], false); cap(m, ptsAt(last), rings[rings.length - 1], true);
    if (bevelTop) {                                              // turned over in z (a mirror, so the triangles flip too)
      for (let i = 2; i < m.verts.length; i += 3) m.verts[i] = t - m.verts[i];
      for (let i = 0; i < m.tris.length; i += 3) { const q = m.tris[i + 1]; m.tris[i + 1] = m.tris[i + 2]; m.tris[i + 2] = q; }
    }
    // centre on z (the bead's middle is z = 0)
    for (let i = 2; i < m.verts.length; i += 3) m.verts[i] -= t / 2;
    return m;
  }
  // A lathe round the X axis (the rope): profile [[x, r], ...] left to right, r(angle) optional; a hole of HOLE through it
  // These print stood on their left end (x = -a on the bed). 2026-12-01 (the green tree's rough underside): going up from
  // the bed the bead may widen by at most 45°, so the rondelle's, cube's, barrel's and tube's rounded bottoms become a 45°
  // cone where they were steeper (the top end stays as drawn); mod's widest point counts.
  function lathe(profile, seg, mod, hole = HOLE / 2) {
    let wide = 1; if (mod) for (let k = 0; k < seg; k++) wide = Math.max(wide, mod(k / seg * Math.PI * 2, 0));
    profile = profile.map(p => p.slice());
    for (let i = profile.length - 2; i >= 0; i--) profile[i][1] = Math.max(profile[i][1], profile[i + 1][1] - (profile[i + 1][0] - profile[i][0]) / wide);
    const m = newMesh(), rings = [], holes = [];
    const at = (x, r, k) => { const a = k / seg * Math.PI * 2, rr = mod ? r * mod(a, x) : r; return [x, rr * Math.cos(a), rr * Math.sin(a)]; };
    for (const [x, r] of profile) { const base = m.verts.length / 3; for (let k = 0; k < seg; k++) m.verts.push(...at(x, r, k)); rings.push(Array.from({ length: seg }, (_, k) => base + k)); }
    const h = hole;
    for (const x of [profile[0][0], profile[profile.length - 1][0]]) { const base = m.verts.length / 3; for (let k = 0; k < seg; k++) { const a = k / seg * Math.PI * 2; m.verts.push(x, h * Math.cos(a), h * Math.sin(a)); } holes.push(Array.from({ length: seg }, (_, k) => base + k)); }
    for (let i = 0; i + 1 < rings.length; i++) wall(m, rings[i], rings[i + 1]);
    wall(m, holes[1], holes[0]);                                   // the hole's wall, facing in
    // the two end faces: a band between the outer ring and the hole (outward normals -X at the left, +X at the right)
    const band = (o, i, left) => { for (let k = 0; k < seg; k++) { const j = (k + 1) % seg; if (left) m.tris.push(o[k], i[k], i[j], o[k], i[j], o[j]); else m.tris.push(o[k], o[j], i[j], o[k], i[j], i[k]); } };
    band(rings[0], holes[0], true); band(rings[rings.length - 1], holes[1], false);
    return m;
  }

  // A spacer's lathe profile: half-length along the rope, and r(x)
  function lathePart(s, R) {
    const prof = (a, f, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const x = -a + 2 * a * i / n; return [x, Math.max(HOLE / 2 + 1.6, f(x))]; });
    if (s === "rondelle") { const a = R * 0.62; return { mesh: lathe(prof(a * 0.92, x => R * Math.pow(Math.max(0, 1 - Math.abs(x / a) ** 2.4), 1 / 2.4)), 48), len: a * 1.84 }; }
    if (s === "ribbed" || s === "pumpkin") {
      const a = R * 0.72, ribs = s === "pumpkin" ? 8 : 12, deep = s === "pumpkin" ? 0.09 : 0.05, squash = s === "pumpkin" ? 0.86 : 1;
      return { mesh: lathe(prof(a * squash, x => Math.sqrt(Math.max(0, R * R - (x / squash) ** 2))), 96, a2 => 1 - deep * (1 - Math.cos(ribs * a2)) / 2), len: a * squash * 2 };
    }
    if (s === "gem") { const a = R * 0.66; return { mesh: lathe([[-a, R * 0.62], [-a * 0.45, R * 0.95], [a * 0.45, R * 0.95], [a, R * 0.62]], 8), len: a * 2, flat: true }; }
    if (s === "block") {
      const a = R * 0.72, e = R * 0.2;
      return { mesh: lathe(prof(a, x => { const d = a - Math.abs(x); return d >= e ? a : a - e + Math.sqrt(Math.max(0, e * e - (e - d) ** 2)); }, 20), 64, ang => 1 / Math.pow(Math.abs(Math.cos(ang)) ** 6 + Math.abs(Math.sin(ang)) ** 6, 1 / 6)), len: a * 2 };
    }
    if (s === "barrel") { const a = R * 0.82, r0 = R * 0.72; return { mesh: lathe(prof(a, x => { const d = a - Math.abs(x), e = R * 0.18; const body = r0 * (1 + 0.1 * (1 - (x / a) ** 2)); return d >= e ? body : body - e + Math.sqrt(Math.max(0, e * e - (e - d) ** 2)); }, 22), 48), len: a * 2 }; }
    if (s === "tube") {                                            // straight sides, rounded ends, a bore about half its width
      const a = R * 0.78, ro = R * 0.86, e = R * 0.22, bore = R * 0.46;
      const pr = Array.from({ length: 21 }, (_, i) => { const x = -a + 2 * a * i / 20, d = a - Math.abs(x); return [x, d >= e ? ro : ro - e + Math.sqrt(Math.max(0, e * e - (e - d) ** 2))]; });
      return { mesh: lathe(pr.map(([x, r]) => [x, Math.max(bore + 1.6, r)]), 48, null, bore), len: a * 2 };
    }
    const a = R * 0.74;                                            // ball: flats where the overhang reaches 45°
    return { mesh: lathe(prof(a, x => Math.sqrt(Math.max(0, R * R - x * x)), 20), 48), len: a * 2 };
  }

  // One bead's mesh(es) for the preview: { parts: [{ mesh, role: "bead" | "ink" }], len: along the rope, h: height }
  // Bodies are cached by shape and size; a letter's ink separately by letter, font and style, and only when asked for
  // (opts.letterMesh), so working out lengths and prices never makes ink before the font has loaded (2026-12-01).
  const meshCache = new Map(), inkCache = new Map();
  function beadParts(b, size, opts = {}) {
    const S = SIZES[size] || SIZES.M;
    if (b.letter) {
      const shape = LETTER_SHAPES[opts.shape] ? opts.shape : "round", fd = faceDown(opts.lettering), key = `L|${shape}|${size}|${fd ? 1 : 0}`, T = letterT(shape, S), ST = { ...S, t: T };
      if (!meshCache.has(key)) { const R = S.d / 2, e = T * (shape === "puck" ? 0.3 : 0.2), outline = flatOutline(shape, R, e); meshCache.set(key, { mesh: coin(outline, T, e, fd), len: widthOf(outline), outline }); }
      const body = meshCache.get(key), parts = [{ mesh: body.mesh, role: "bead" }];
      if (opts.letterMesh) {
        const f = opts.font || {}, ik = `${b.ch}|${letterSize(b.ch, opts.font, shape, ST, b.word).k.toFixed(2)}|${f.web}|${f.weight}|${shape}|${opts.lettering}|${size}`;
        if (!inkCache.has(ik)) inkCache.set(ik, opts.letterMesh(b.ch, opts.font, shape, ST, opts.lettering, undefined, null, b.word));
        const ink = inkCache.get(ik);
        // sculpted: the rounded letter, and the groove round it (drawn a shade darker than the bead)
        if (ink && ink.sculpted) parts.push({ mesh: ink.letter, role: "ink" }, { mesh: ink.groove, role: "groove" });
        else if (ink) parts.push({ mesh: ink, role: "ink" });
      }
      return { parts, len: body.len, h: S.d };
    }
    if (b.big) {
      const T = letterT(LETTER_SHAPES[opts.shape] ? opts.shape : "round", S), body = bigBody(b.s, size, T), parts = [{ mesh: body.mesh, role: "bead" }];
      if (opts.letterMesh && DETAIL[b.s]) {
        const ik = `D|${b.s}|${size}|${T}`;
        if (!inkCache.has(ik)) inkCache.set(ik, detailMesh(b.s, body, S, 0.25, T / 2 - INK, T / 2 + 0.06));
        if (inkCache.get(ik)) parts.push({ mesh: inkCache.get(ik), role: "ink" });
      }
      return { parts, len: body.len, h: S.d, outline: body.outline, t: T };
    }
    const key = `S|${b.s}|${b.small ? 1 : 0}|${size}`;
    if (meshCache.has(key)) return meshCache.get(key);
    let res;
    if (SPACERS[b.s].kind === "flat") {
      const R = S.d / 2 * CHARM * (b.small ? SMALL : 1), t = S.t * (b.small ? 0.8 : 0.9), e = t * 0.22, outline = flatOutline(b.s, R, e);
      res = { parts: [{ mesh: coin(outline, t, e), role: "bead" }], len: widthOf(outline), h: R * 2, outline, t };
    } else {
      const R = S.d / 2 * SPACER * (b.small ? SMALL : 1) * (b.s === "rondelle" ? 1.12 : 1);
      const L = lathePart(b.s, R);
      res = { parts: [{ mesh: L.mesh, role: "bead", flat: L.flat }], len: L.len, h: R * 2 };
    }
    meshCache.set(key, res);
    return res;
  }
  // a chunky bead's body: the shape as tall (or as wide) as a letter bead, T thick. Those with details print face down, like
  // inlaid letters, so the bevel for the bed goes on the face.
  function bigBody(name, size, T) {
    const S = SIZES[size] || SIZES.M, key = `B|${name}|${size}|${T}`;
    if (!meshCache.has(key)) {
      const u = unit(bigName(name, size)); let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const [x, y] of u) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const k = S.d / Math.max(x1 - x0, y1 - y0), e = S.d * bigEdge(name), outline = smoothOutline(u.map(([x, y]) => [x * k, y * k]), e + 0.6, 240);
      meshCache.set(key, { mesh: coin(outline, T, e, !!DETAIL[name]), len: widthOf(outline), outline, k, e });
    }
    return meshCache.get(key);
  }
  // its details, as a flat mesh from z0 to z1 (kept inside the flat of the face)
  function detailMesh(name, body, S, cell, z0, z1) {
    if (typeof Tags === "undefined" || typeof document === "undefined") return null;
    const W = S.d * 1.3, pic = Tags.canvasMm(W, W, cell), g = pic.g, k = body.k, d = details(name), at = ([x, y]) => [W / 2 + x, W / 2 - y];
    g.save(); g.beginPath(); inset(body.outline, body.e + 0.5).forEach((p, i) => g[i ? "lineTo" : "moveTo"](...at(p))); g.closePath(); g.clip();
    g.strokeStyle = g.fillStyle; g.lineJoin = "round";
    if (d.pipe) { g.lineWidth = PIPE.w * S.d; g.beginPath(); inset(body.outline, body.e + PIPE.in * S.d).forEach((p, i) => g[i ? "lineTo" : "moveTo"](...at(p))); g.closePath(); g.stroke(); }
    for (const [x, y, r] of d.dots) { g.beginPath(); g.arc(...at([x * k, y * k]), r * k, 0, 7); g.fill(); }
    for (const l of d.lines) { g.lineCap = l.butt ? "butt" : "round"; g.lineWidth = l.w * k; g.beginPath(); l.pts.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](...at([x * k, y * k]))); g.stroke(); }
    g.restore();
    return Tags.flatMesh(pic.c, cell, (u, v) => [u - W / 2, v - W / 2], z0, z1);
  }
  // a flat bead's outline in mm: the unit shape at radius R, smoothed so the rounded edge e stays clean (a circle needs none)
  const flatOutline = (name, R, e) => { const pts = unit(name).map(([x, y]) => [x * R, y * R]); return name === "round" || name === "puck" ? pts : smoothOutline(pts, e + 0.8); };
  const widthOf = pts => { let a = Infinity, z = -Infinity; for (const [x] of pts) { a = Math.min(a, x); z = Math.max(z, x); } return z - a; };

  // The letter on a bead's face, as a flat mesh from the font (Tags.flatMesh). On its own canvas, so the browser draws the
  // real font; the box it must fit depends on the bead's shape.
  const SMALL_MIN = 0.6;
  // the font size (mm) a letter gets, and the box it sits in
  function letterSize(ch, font, shape, S, word = "") {
    const F = font || { web: "Poppins", weight: 800 };
    const R = S.d / 2, box = shape === "heart" ? [R * 0.9, R * 0.8, -R * 0.1] : shape === "square" ? [R * 1.15, R * 1.05, 0] : [R * 1.05, R * 0.98, 0];
    const g0 = document.createElement("canvas").getContext("2d");
    g0.font = `${F.weight} 100px "${F.web}", "Segoe UI Symbol", sans-serif`;
    const inkOf = c => { const m = g0.measureText(c); return [(m.actualBoundingBoxLeft + m.actualBoundingBoxRight) || 60, (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) || 70]; };
    // One font size for the whole garland (2026-12-10, the user: "the letters in some fonts are inconsistent"): the biggest
    // that fits every letter in it. Before, each letter was blown up to fill its own bead, so an "a" or an "r" came out fatter
    // than the "B" beside it. A wide letter (W, M) may run wider than the box, as far as its corners stay on the flat face.
    // Symbols (a heart, a star) come from another font, so they still fill the box by themselves.
    const fit = c => { const [w, h] = inkOf(c); return Math.min(box[0] * 1.15 / w, box[1] / h, Math.hypot(box[0], box[1]) / Math.hypot(w, h)) * 100; };
    let k;                                                          // the font size (mm)
    if (sized(ch)) {
      const all = word || ch;
      k = Math.min(...[...all].map(fit));
      // scripts (Pacifico, Lobster) have tiny small letters beside their capitals: there the shared size goes up until the
      // small letters are SMALL_MIN of the box's height, and a letter too tall for that stays as big as its own bead allows
      if (/\p{Ll}/u.test(all)) k = Math.min(fit(ch), Math.max(k, SMALL_MIN * box[1] / inkOf("x")[1] * 100));
    } else { const [w, h] = inkOf(ch); k = Math.min(box[0] / w, box[1] / h) * 100; }
    return { k, box };
  }
  function letterPic(ch, font, shape, S, cell, word = "") {
    const F = font || { web: "Poppins", weight: 800 };
    const { k, box } = letterSize(ch, F, shape, S, word);
    const W = S.d * 1.2, Hh = S.d * 1.2, pic = Tags.canvasMm(W, Hh, cell);
    pic.g.font = `${F.weight} ${k}px "${F.web}", "Segoe UI Symbol", sans-serif`;
    pic.g.textAlign = "left"; pic.g.textBaseline = "alphabetic";
    const m2 = pic.g.measureText(ch);
    // centre the ink itself (not the font's box); box[2] moves it down (a heart's letter sits low)
    const x = W / 2 + (m2.actualBoundingBoxLeft - m2.actualBoundingBoxRight) / 2, y = Hh / 2 + (m2.actualBoundingBoxAscent - m2.actualBoundingBoxDescent) / 2 - box[2];
    if (isIcon(ch)) {
      // an icon bead: the charm's outline, as big as fits the box (the same box a letter gets)
      const pts = unit(ch.slice(1)), k = Math.min(box[0], box[1]) / 2 * 0.98;
      pic.g.beginPath(); pts.forEach(([px, py], i) => pic.g[i ? "lineTo" : "moveTo"](W / 2 + px * k, Hh / 2 - box[2] - py * k)); pic.g.closePath(); pic.g.fill();
    } else pic.g.fillText(ch, x, y);
    return { c: pic.c, W, Hh, toXY: (u, v) => [u - W / 2, v - Hh / 2] };
  }
  // the picture's letter as a mask, and back to a picture (for growing and shrinking it with exact distances)
  function maskOf(c) { const d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data, m = new Uint8Array(c.width * c.height); for (let i = 0; i < m.length; i++) m[i] = d[i * 4] > 127 ? 1 : 0; return m; }
  function picOf(m, w, h) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"), img = g.createImageData(w, h);
    for (let i = 0; i < m.length; i++) { const v = m[i] ? 255 : 0; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0); return c;
  }
  const resized = (m, w, h, mm, cell) => {                 // grown (mm > 0) or shrunk (mm < 0)
    if (mm > 0) { const d = edt(m, w, h); return d.map(v => v <= mm / cell ? 1 : 0); }
    const d = edt(m.map(v => v ? 0 : 1), w, h); return d.map(v => v > -mm / cell ? 1 : 0);
  };
  const mergeMeshes = list => { const o = newMesh(); for (const q of list) { if (!q) continue; const base = o.verts.length / 3; for (const v of q.verts) o.verts.push(v); for (const t of q.tris) o.tris.push(t + base); } return o; };
  // A sculpted letter: flat-sided up to the dome, then rounded over the top in thin steps (each step its own closed slab).
  // base: where its bottom sits (z). Returns the slabs.
  function sculptSlabs(L, cell, base) {
    const { SUNK, PROUD, DOME } = SCULPT, w = L.c.width, h = L.c.height, m = maskOf(L.c), slabs = [];
    const top = base + SUNK + PROUD, start = top - DOME, steps = 5;
    slabs.push(Tags.flatMesh(L.c, cell, L.toXY, base, start + 0.02));
    for (let i = 0; i < steps; i++) {
      const z0 = start + i / steps * DOME, z1 = start + (i + 1) / steps * DOME, q = (z1 - start) / DOME;
      const shrink = DOME * (1 - Math.sqrt(Math.max(0, 1 - q * q)));
      const pic = picOf(resized(m, w, h, -Math.max(cell, shrink), cell), w, h);
      const slab = Tags.flatMesh(pic, cell, L.toXY, z0, z1 + (i < steps - 1 ? 0.02 : 0));
      if (slab) slabs.push(slab);
    }
    return slabs.filter(Boolean);
  }
  // the letter on a bead's face (z relative to the bead's middle, its face at S.t / 2)
  function letterMesh(ch, font, shape, S, lettering, cell = 0.25, zs = null, word = "") {
    if (typeof Tags === "undefined" || typeof document === "undefined") return null;
    const L = letterPic(ch, font, shape, S, cell, word), face = S.t / 2;
    if (lettering === "sculpted" && !zs) {
      const letter = mergeMeshes(sculptSlabs(L, cell, face - SCULPT.SUNK));
      const groove = Tags.flatMesh(picOf(resized(maskOf(L.c), L.c.width, L.c.height, 0.7, cell), L.c.width, L.c.height), cell, L.toXY, face - 0.03, face + 0.05);
      return { sculpted: true, letter, groove };
    }
    const W = L.W, Hh = L.Hh, pic = { c: L.c };
    const z0 = zs ? zs[0] : lettering === "raised" ? S.t / 2 - 0.2 : S.t / 2 - 1.2, z1 = zs ? zs[1] : lettering === "raised" ? S.t / 2 + 1.2 : S.t / 2 + 0.06;
    return Tags.flatMesh(pic.c, cell, (u, v) => [u - W / 2, v - Hh / 2], z0, z1);
  }

  // ---------------- print parts (Bead Studio) ----------------
  // One bead as it prints, sitting on the bed (z from 0), centred on x = y = 0:
  //  - coins (letter beads and flat charms) lie face up, with the rope channel along X as a NEGATIVE part: a teardrop with
  //    a flat top (45° sides, a 3 mm bridge) so it prints without supports; the letter is a MODIFIER on the letter colour
  //    in the top 1.2 mm (inlaid), a part on top (raised) or a NEGATIVE part (engraved).
  //  - round spacers stand on one flat end, their hole straight up.
  // parts: [{ name, mesh, subtype: normal_part | modifier_part | negative_part, colour }]
  //  - 2026-12-02 (the user: inlaid round beads "printed ok but a little funny on the rise after, ideally printing face
  //    down"): letter beads with INLAID letters print FACE DOWN, turned over round the rope (X), so the face and its
  //    letter come off the textured plate, and the 45° bevel is on the face's edge (coin bevelTop). The inlay is the
  //    first 1.2 mm. Raised, engraved and sculpted letters stay face up: face down they'd stand on the letter or bridge
  //    over its groove.
  const INK = 1.2;
  const faceDown = lettering => lettering === "inlay";
  const turnOver = (m, t) => ({ verts: m.verts.map((v, i) => i % 3 === 1 ? -v : i % 3 === 2 ? t - v : v), tris: m.tris.slice() });  // 180° round X
  function channel(len, zc, r = HOLE / 2) {
    const prof = [];                                         // (y, z) round the hole, anticlockwise from the left 45° point
    for (let i = 0; i <= 24; i++) { const a = Math.PI * 0.75 + i / 24 * Math.PI * 1.5; prof.push([r * Math.cos(a), zc + r * Math.sin(a)]); }
    const top = zc + r * 1.15, half = r * Math.SQRT2 - r * 1.15;
    prof.push([half, top], [-half, top]);
    const m = newMesh(), x0 = -len / 2, x1 = len / 2;
    const ringX = x => { const base = m.verts.length / 3; for (const [y, z] of prof) m.verts.push(x, y, z); return prof.map((_, i) => base + i); };
    const a = ringX(x0), b = ringX(x1), n = prof.length;
    // the (y, z) loop seen from +X runs anticlockwise, so walls go a -> b with this winding and the caps face out
    for (let j = 0; j < n; j++) { const k = (j + 1) % n; m.tris.push(a[j], b[k], a[k], a[j], b[j], b[k]); }
    const flat = []; for (const p of prof) flat.push(p[0], p[1]);
    const t = ear(flat);
    for (let i = 0; i < t.length; i += 3) { m.tris.push(a[t[i]], a[t[i + 1]], a[t[i + 2]]); m.tris.push(b[t[i]], b[t[i + 2]], b[t[i + 1]]); }
    for (let i = 0; i < m.tris.length; i += 3) { const q = m.tris[i + 1]; m.tris[i + 1] = m.tris[i + 2]; m.tris[i + 2] = q; }   // outward
    return m;
  }
  const lift = (m, dz) => ({ verts: m.verts.map((v, i) => i % 3 === 2 ? v + dz : v), tris: m.tris.slice() });
  function printParts(b, it, font, cell = 0.1) {
    const S = SIZES[it.z] || SIZES.M;
    if (b.letter) {
      const nm = b.face ? `${SPACERS[b.s].label} icon` : b.ch;   // what the print list calls it
      const fd = faceDown(it.m), p = beadParts(b, it.z, { shape: it.s, lettering: it.m }), t = letterT(it.s, S), ST = { ...S, t };
      const body = fd ? turnOver(lift(p.parts[0].mesh, t / 2), t) : lift(p.parts[0].mesh, t / 2);
      const parts = [{ name: `Letter ${nm}`, mesh: body, subtype: "normal_part", colour: b.c },
        { name: "Rope hole", mesh: channel(p.len + 4, t / 2), subtype: "negative_part", colour: b.c }];
      if (it.m === "sculpted") {
        // the bead gets a groove (the letter grown by CLEAR, cut SUNK deep); the letter prints on its own, flat side down
        if (typeof Tags === "undefined" || typeof document === "undefined") return { parts, w: p.len, h: S.d, height: t, extra: [] };
        const L = letterPic(b.ch, font, it.s, ST, cell, b.word), w = L.c.width, h = L.c.height;
        const groove = Tags.flatMesh(picOf(resized(maskOf(L.c), w, h, SCULPT.CLEAR, cell), w, h), cell, L.toXY, t - SCULPT.SUNK - 0.2, t + 0.5);
        if (groove) parts.push({ name: `${nm} groove`, mesh: groove, subtype: "negative_part", colour: b.c });
        const slabs = sculptSlabs(L, cell, 0);
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const q of slabs) for (let i = 0; i < q.verts.length; i += 3) { x0 = Math.min(x0, q.verts[i]); x1 = Math.max(x1, q.verts[i]); y0 = Math.min(y0, q.verts[i + 1]); y1 = Math.max(y1, q.verts[i + 1]); }
        const piece = { name: `${nm} sculpted letter`, parts: slabs.map((q, i) => ({ name: i ? `${nm} top ${i}` : `${nm} letter`, mesh: q, subtype: "normal_part", colour: b.k })), w: x1 - x0, h: y1 - y0, height: SCULPT.SUNK + SCULPT.PROUD };
        return { parts, w: p.len, h: S.d, height: t, extra: [piece] };
      }
      const zs = it.m === "raised" ? [t - 0.2, t + INK] : it.m === "engraved" ? [t - INK, t + 0.5] : fd ? [t - INK, t] : [t - INK, t + 0.3];
      let ink = letterMesh(b.ch, font, it.s, ST, it.m, cell, zs, b.word);
      if (ink && fd) ink = turnOver(ink, t);                     // face down: the inlay is the first 1.2 mm, reading right way round from the face
      if (ink) parts.push({ name: `${nm} ${LETTERING[it.m].label.toLowerCase()}`, mesh: ink, subtype: it.m === "raised" ? "normal_part" : it.m === "engraved" ? "negative_part" : "modifier_part", colour: it.m === "engraved" ? b.c : b.k });
      return { parts, w: p.len, h: S.d, height: t + (it.m === "raised" ? INK : 0) };
    }
    if (b.big) {
      // chunky: the details are the first 1.2 mm on the plate (face down, like an inlaid letter)
      const p = beadParts(b, it.z, { shape: it.s }), t = p.t, fd = !!DETAIL[b.s], nm = `Chunky ${SPACERS[b.s].label.toLowerCase()}`;
      const up = lift(p.parts[0].mesh, t / 2); let y0 = Infinity, y1 = -Infinity; for (const [, y] of p.outline) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const parts = [{ name: nm, mesh: fd ? turnOver(up, t) : up, subtype: "normal_part", colour: b.c }, { name: "Rope hole", mesh: channel(p.len + 4, t / 2), subtype: "negative_part", colour: b.c }];
      const ink = fd && detailMesh(b.s, bigBody(b.s, it.z, t), S, cell, t - INK, t);
      if (ink) parts.push({ name: `${SPACERS[b.s].label} details`, mesh: turnOver(ink, t), subtype: "modifier_part", colour: b.k });
      return { parts, w: p.len, h: y1 - y0, height: t };
    }
    const p = beadParts(b, it.z);
    if (SPACERS[b.s].kind === "flat") {
      const t = p.t, body = lift(p.parts[0].mesh, t / 2);
      let y0 = Infinity, y1 = -Infinity; for (const [, y] of p.outline) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      return { parts: [{ name: SPACERS[b.s].label, mesh: body, subtype: "normal_part", colour: b.c }, { name: "Rope hole", mesh: channel(p.len + 4, t / 2), subtype: "negative_part", colour: b.c }], w: p.len, h: y1 - y0, height: t };
    }
    // a lathe round X, stood on end: (x, y, z) -> (y, z, x + len / 2)
    const m = p.parts[0].mesh, v = m.verts, out = new Array(v.length);
    for (let i = 0; i < v.length; i += 3) { out[i] = v[i + 1]; out[i + 1] = v[i + 2]; out[i + 2] = v[i] + p.len / 2; }
    let r = 0; for (let i = 0; i < out.length; i += 3) r = Math.max(r, Math.hypot(out[i], out[i + 1]));
    return { parts: [{ name: SPACERS[b.s].label, mesh: { verts: out, tris: m.tris.slice() }, subtype: "normal_part", colour: b.c }], w: r * 2, h: r * 2, height: p.len };
  }

  // ---------------- hanging loops (2026-12-01) ----------------
  // A printed loop for each end of the rope (the user: "plain hanging loops ... add the loops into the print profile"):
  // a flat ring to hang on a hook or nail, and a stem the rope runs into, with the rope channel along X (a flat-topped
  // teardrop, as the beads have). Thread the rope into the stem from the bead side and knot it inside the ring: the knot
  // can't pull back through the 12 mm hole. Prints flat in one colour (the rope's), no supports.
  // Its own frame (the preview's): the rope comes in at x = 0 along +X, the ring's middle at x = reach, z = 0 the middle.
  const LOOP = { S: { ri: 16, w: 7 }, M: { ri: 18, w: 8 }, L: { ri: 20, w: 9 }, XL: { ri: 24, w: 11 } }, LOOP_T = 20, STEM = 30, STEM_H = 24;
  function washer(ro, ri, t, e, seg = 72) {
    // a rounded-rectangle section (r, z), anticlockwise, turned round Z
    // the bottom corners (the bed side) are round only down to 45°, then a straight 45° bevel to the bed, like coin()
    const sec = [], arc = (cr, cz, a0, a1 = a0 + Math.PI / 2, n = 5) => { for (let i = 0; i <= n; i++) { const a = a0 + i / n * (a1 - a0); sec.push([cr + e * Math.cos(a), cz + e * Math.sin(a)]); } };
    const bev = e * BEVEL * 2;
    sec.push([ro - bev, -t / 2]); arc(ro - e, -t / 2 + e, -Math.PI / 4, 0, 4);
    arc(ro - e, t / 2 - e, 0); arc(ri + e, t / 2 - e, Math.PI / 2);
    arc(ri + e, -t / 2 + e, Math.PI, Math.PI * 1.25, 4); sec.push([ri + bev, -t / 2]);
    const m = newMesh(), n = sec.length;
    for (let k = 0; k < seg; k++) { const a = k / seg * Math.PI * 2; for (const [r, z] of sec) m.verts.push(r * Math.cos(a), r * Math.sin(a), z); }
    for (let k = 0; k < seg; k++) { const k2 = (k + 1) % seg; for (let j = 0; j < n; j++) { const j2 = (j + 1) % n, a = k * n + j, b = k * n + j2, c = k2 * n + j, d = k2 * n + j2; m.tris.push(a, c, d, a, d, b); } }
    return m;
  }
  const loopCache = new Map();
  function hangLoop(size) {
    const z = LOOP[size] ? size : "M";
    if (loopCache.has(z)) return loopCache.get(z);
    const { ri, w } = LOOP[z], ro = ri + w, e = 3, h = STEM_H / 2, reach = STEM + ri, pts = [];
    for (let i = 0; i < 40; i++) { const a = -Math.PI / 2 + i / 39 * Math.PI; pts.push([STEM - h + h * Math.cos(a), h * Math.sin(a)]); }
    for (let i = 0; i < 40; i++) { const a = Math.PI / 2 + i / 39 * Math.PI; pts.push([h + h * Math.cos(a), h * Math.sin(a)]); }
    const stem = coin(pts, LOOP_T, e), ring = washer(ro, ri, LOOP_T, e);
    ring.verts = ring.verts.map((v, i) => i % 3 === 0 ? v + reach : v);
    const res = { stem, ring, reach, ri, ro, len: reach + ro, h: ro * 2, t: LOOP_T };
    loopCache.set(z, res); return res;
  }
  const loopColour = it => (ROPES.find(r => r[0] === it.r) || ROPES[0])[2];
  // one loop as it prints (flat on the bed, z from 0): { name, parts, w, h, height }; a garland with loops needs two
  function printLoop(it) {
    const L = hangLoop(it.z), c = loopColour(it), hole = channel(STEM + 2, LOOP_T / 2);
    hole.verts = hole.verts.map((v, i) => i % 3 === 0 ? v + STEM / 2 : v);
    return { name: "Hanging loop", w: L.len, h: L.h, height: LOOP_T, parts: [
      { name: "Loop stem", mesh: lift(L.stem, LOOP_T / 2), subtype: "normal_part", colour: c },
      { name: "Loop ring", mesh: lift(L.ring, LOOP_T / 2), subtype: "normal_part", colour: c },
      { name: "Rope hole", mesh: hole, subtype: "negative_part", colour: c }] };
  }

  // where the beads sit along the rope (mm from the first bead's left end) and the garland's length
  function layout(it, opts = {}) {
    const seq = sequence(it), size = SIZES[it.z] ? it.z : "M";
    let s = 0;
    const beads = seq.map(b => { const p = beadParts(b, size, opts); const at = s + p.len / 2; s += p.len + GAP; return { ...b, at, ...p }; });
    const run = Math.max(0, s - GAP);
    return { beads, run, total: run + 2 * TAIL, size };
  }

  // ---------------- volumes, grams ----------------
  function volume(m) {
    let v = 0; const V = m.verts, T = m.tris;
    for (let i = 0; i < T.length; i += 3) {
      const a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3;
      v += V[a] * (V[b + 1] * V[c + 2] - V[b + 2] * V[c + 1]) - V[a + 1] * (V[b] * V[c + 2] - V[b + 2] * V[c]) + V[a + 2] * (V[b] * V[c + 1] - V[b + 1] * V[c]);
    }
    return Math.abs(v / 6);
  }
  // about what a print weighs: 3 walls and 15% infill on chunky beads is roughly 40% of solid PLA (1.24 g/cm³)
  const grams = beads => Math.round(beads.reduce((g, b) => g + b.parts.reduce((s, p) => s + volume(p.mesh), 0), 0) / 1000 * 1.24 * 0.4);

  // ---------------- clean-up and design codes (RTB1-) ----------------
  function clean(it, fonts) {
    it = it || {};
    const p = PRESETS[it.p] || PRESETS[DEFAULT_PRESET];
    const toks = (a, max, d) => (Array.isArray(a) ? a : d).slice(0, max).map(t => token(parseToken(t)));
    const cols = (Array.isArray(it.c) && it.c.length ? it.c : p.c).slice(0, 6).filter(knownColour);
    const o = {};
    if (it.o && typeof it.o === "object") for (const [k, v] of Object.entries(it.o)) if (/^\d+$/.test(k) && +k < 200) o[k] = knownColour(v) ? v : token(parseToken(v));
    return {
      x: String(it.x ?? "").replace(/\s+/g, " ").slice(0, MAX_CHARS),
      f: fonts && fonts[it.f] && FONT_KEYS.includes(it.f) ? it.f : p.f,
      z: SIZES[it.z] ? it.z : "M",
      s: LETTER_SHAPES[it.s] ? it.s : p.s,
      m: LETTERING[it.m] ? it.m : p.m,
      c: cols.length ? cols : ["White"],
      k: knownColour(it.k) ? it.k : p.k,
      b: toks(it.b, MAX_SLOTS, p.b), e: toks(it.e, MAX_ENDS, p.e), g: toks(it.g, MAX_SLOTS, p.g),
      r: ROPES.some(r => r[0] === it.r) ? it.r : ROPES.some(r => r[0] === p.r) ? p.r : "Natural",
      t: ENDS[it.t] ? it.t : OLD_ENDS[it.t] || p.t,
      o, p: PRESETS[it.p] ? it.p : "",
    };
  }
  // a new garland from a theme, keeping the words
  function fromPreset(id, words) {
    const p = PRESETS[id] || PRESETS[DEFAULT_PRESET];
    return clean({ x: words ?? p.sample, f: p.f, z: "M", s: p.s, m: p.m, c: p.c.slice(), k: p.k, b: p.b.slice(), e: p.e.slice(), g: p.g.slice(), r: p.r, t: p.t, o: {}, p: id }, null);
  }
  function describe(it) {
    const seq = sequence(it), L = seq.filter(b => b.letter && !b.face).length, I = seq.filter(b => b.face).length, C = seq.filter(b => b.big).length;
    return `"${it.x.trim()}", ${LETTER_SHAPES[it.s].toLowerCase()} ${LETTERING[it.m].label.toLowerCase()} letters, ${it.z === "XL" ? "XL" : SIZES[it.z].label.toLowerCase()}, ${L} letter${L === 1 ? "" : "s"}${I ? ` + ${I} icon bead${I === 1 ? "" : "s"}` : ""}${C ? ` + ${C} chunky bead${C === 1 ? "" : "s"}` : ""} + ${seq.length - L - I - C} spacers, ${it.r.toLowerCase()} rope, ${ENDS[it.t].toLowerCase()}`;
  }

  const PREFIX = "RTB1-";
  const b64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64 = s => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
  async function pipe(bytes, stream) { const w = stream.writable.getWriter(); w.write(bytes); w.close(); return new Uint8Array(await new Response(stream.readable).arrayBuffer()); }
  async function encode(design, fonts) {
    const slim = {}, name = String(design.n || "").trim().slice(0, 40);
    if (name) slim.n = name;
    slim.g = design.g.map(it => { const o = clean(it, fonts); if (!Object.keys(o.o).length) delete o.o; if (!o.p) delete o.p; return o; });
    return PREFIX + b64(await pipe(new TextEncoder().encode(JSON.stringify(slim)), new CompressionStream("deflate-raw")));
  }
  async function decode(text, fonts) {
    const m = String(text || "").match(/RTB(\d+)-([A-Za-z0-9_-]+)/);
    if (!m) throw new Error("there's no bead garland code in that (it starts with RTB1-)");
    if (m[1] !== "1") throw new Error(`that's a newer kind of code (RTB${m[1]})`);
    let json;
    try { json = JSON.parse(new TextDecoder().decode(await pipe(unb64(m[2]), new DecompressionStream("deflate-raw")))); }
    catch { throw new Error("the code is incomplete or mistyped (copy the whole thing)"); }
    if (!json || !Array.isArray(json.g) || !json.g.length) throw new Error("the code has no garlands in it");
    return { code: PREFIX + m[2], n: String(json.n || "").slice(0, 40), g: json.g.slice(0, 20).map(it => clean(it, fonts)) };
  }

  return {
    SIZES, HOLE, ROPE, SCULPT, LOOP_T, hangLoop, printLoop, loopColour, letterT, GAP, TAIL, LETTER_SHAPES, LETTERING, ENDS, ROPES, FONT_KEYS, COLOURS, SPACERS, PRESETS, DEFAULT_PRESET, PRICES,
    isIcon, DETAIL, details, bigSvg,
    MAX_CHARS, MAX_SLOTS, MAX_ENDS, colourHex, knownColour, parseToken, token, sequence, beadParts, letterMesh, layout, unit,
    price, sku, grams, volume, clean, fromPreset, describe, encode, decode, PREFIX, printParts, channel, INK,
  };
})();
if (typeof module !== "undefined") module.exports = Beads;

// ---- product.js ----
// Name bead garlands for the RT3D workspace (customiser v2, 2026-12-11). Every bead is its own part on the rope. Beads, sizes,
// prices and RTB1- codes all come from beads.js untouched; a bead changed by itself goes in the code's own "o" list.
"use strict";

const Product = (() => {
  const B = Beads, F = DesignCode.FONTS, { ICON } = Shapes, hex = B.colourHex, copy = x => JSON.parse(JSON.stringify(x));
  const fontOf = it => F[it.f] || F.poppins, known = c => B.knownColour(c) ? c : "White";

  // ---- which bead is which: L a letter, B between letters, G for a space, EL and ER the ends. Same order as Beads.sequence ----
  const chars = it => [...String(it.x || "").trim()];
  function tags(it) {
    const out = [], c = chars(it); for (let j = it.e.length - 1; j >= 0; j--) out.push(`EL.0.${j}`);
    c.forEach((ch, i) => { if (ch === " ") { if (c[i - 1] !== " ") it.g.forEach((_, j) => out.push(`G.${i}.${j}`)); return; } if (i > 0 && c[i - 1] !== " ") it.b.forEach((_, j) => out.push(`B.${i}.${j}`)); out.push(`L.${i}.0`); });
    it.e.forEach((_, j) => out.push(`ER.0.${j}`)); return out;
  }
  // change the pattern or the words, and take the beads that were changed one by one along with it. where: a letter's old
  // place in the words to its new one. Gives back which bead is now called what
  function edit(it, fn, where = i => i) {
    const was = tags(it), o = it.o || {}; fn(it); const now = new Map(tags(it).map((t, i) => [t, i])), to = {}, next = {};
    was.forEach((t, i) => { const [k, c, j] = t.split("."), n = k[0] === "E" ? c : where(+c), q = n === null ? undefined : now.get(`${k}.${n}.${j}`); to["b" + i] = q === undefined ? `out${i}` : "b" + q; if (q !== undefined && i in o) next[q] = o[i]; }); it.o = next; return to;
  }
  function setWords(it, v) {
    const a = chars(it), b = [...v.trim()]; let i = 0, j = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    edit(it, t => { t.x = v; }, n => n < i ? n : n >= a.length - j ? n + b.length - a.length : a.length === b.length ? n : null);
  }

  // ---- the rope: the same gentle curve the live designer draws ----
  function catenary(L, sag = 0.1) {
    const X = L / 2 * (1 - sag); let lo = X / 20, hi = X * 50; for (let i = 0; i < 80; i++) { const a = (lo + hi) / 2; if (a * Math.sinh(X / a) > L / 2) lo = a; else hi = a; }
    const a = (lo + hi) / 2, top = a * Math.cosh(X / a);
    return { L, X, low: a - top, at: s => { const sc = Math.max(-L / 2, Math.min(L / 2, s - L / 2)), x = a * Math.asinh(sc / a), ang = Math.atan(sc / a), over = s - L / 2 - sc; return { x: x + over * Math.cos(ang), y: a * Math.cosh(x / a) - top + over * Math.sin(ang), ang }; } };
  }
  function ropeMesh(pts, r, seg = 10) {
    const verts = [], tris = []; let len = 0;
    pts.forEach((p, i) => { if (i) len += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y); const nx = -Math.sin(p.ang), ny = Math.cos(p.ang); for (let k = 0; k < seg; k++) { const a = k / seg * Math.PI * 2, q = r * (1 + 0.13 * Math.cos(3 * a - len * 0.42)); verts.push(p.x + nx * Math.cos(a) * q, p.y + ny * Math.cos(a) * q, Math.sin(a) * q); } });
    for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg; tris.push(a, a + seg, b + seg, a, b + seg, b); } return { verts, tris };
  }
  function peg(x, y, r) {
    const verts = [], tris = [], N = 20; for (const [z, q] of [[-r * 3, r], [r * 1.6, r], [r * 2.4, r * 0.7]]) for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI; verts.push(x + q * Math.cos(a), y + q * Math.sin(a), z); } verts.push(x, y, r * 2.5);
    for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) { const a = k * N + i, b = k * N + (i + 1) % N; tris.push(a, b, b + N, a, b + N, a + N); } for (let i = 0; i < N; i++) tris.push(2 * N + i, 2 * N + (i + 1) % N, 3 * N); return { verts, tris };
  }
  const moved = (m, f) => { const v = []; for (let i = 0; i < m.verts.length; i += 3) { const [x, y] = f(m.verts[i], m.verts[i + 1]); v.push(x, y, m.verts[i + 2]); } return { verts: v, tris: m.tris }; };

  // where everything is, for a design: kept, because the workspace asks often
  let last = ["", null];
  function geo(it) {
    const k = JSON.stringify(it); if (last[0] === k) return last[1];
    const seq = B.sequence(it), lay = B.layout(it, { shape: it.s }), d = B.SIZES[lay.size].d, tail = 60 + d * 0.5, c = catenary(lay.run + 2 * tail), up = -c.low / 2;
    const pose = lay.beads.map(b => { const q = c.at(tail + b.at); return { x: q.x, y: q.y + up, a: q.ang * 180 / Math.PI, s: 1 }; });
    const G = { seq, lay, d, tail, c, up, tg: tags(it), pose, T: B.letterT(it.s, B.SIZES[lay.size]) }; last = [k, G]; return G;
  }
  const poseOf = (it, id) => { const p = id && id[0] === "b" && geo(it).pose[+id.slice(1)]; return p ? { ...p } : null; };

  // the rope, its ends and the two pegs it hangs on
  function ropeParts(it, G) {
    const { c, lay, up } = G, r = B.ROPE / 2, loop = it.t === "loop" ? B.hangLoop(lay.size) : null, trim = loop ? loop.reach : 0, pts = []; for (let i = 0; i <= 240; i++) pts.push(c.at(trim + i / 240 * (c.L - 2 * trim)));
    const list = [["rope", ropeMesh(pts, r)]];
    for (const s of [-1, 1]) {
      if (loop) { const q = c.at(s < 0 ? trim : c.L - trim), dx = s * c.X - q.x, dy = -q.y, l = Math.hypot(dx, dy) || 1, u = dx / l, v = dy / l, on = m => moved(m, (x, y) => [q.x + x * u - y * v, q.y + x * v + y * u]);
        list.push(["loop" + s, on(loop.stem)], ["loop" + s + "r", on(loop.ring)], ["peg" + s, peg(q.x + u * loop.reach, q.y + v * loop.reach + loop.ri - r * 1.5, r * 1.4)]); }
      else { const R = r * 1.6, hx = s * c.X, d = []; for (let i = 0; i <= 18; i++) { const a = -Math.PI / 2 - s * i / 18 * Math.PI * 1.5; d.push({ x: hx + R * Math.cos(a), y: R + R * Math.sin(a) }); } const ex = d[18].x; for (let i = 1; i <= 8; i++) d.push({ x: ex, y: R - i * 12 });
        d.forEach((p, i) => { const o = d[Math.min(i + 1, d.length - 1)], b = d[Math.max(i - 1, 0)]; p.ang = Math.atan2(o.y - b.y, o.x - b.x); }); list.push(["tail" + s, ropeMesh(d, r)], ["peg" + s, peg(hx, R, r * 1.4)]); }
    }
    return list.map(([n, m]) => [n, moved(m, (x, y) => [x, y + up])]);
  }

  async function build(it) {
    const f = fontOf(it); try { await document.fonts.load(`${f.weight} 60px "${f.web}"`, it.x || "A"); } catch { }
    const G = geo(it), { d, c, up, T } = G, lay = B.layout(it, { font: f, shape: it.s, lettering: it.m, letterMesh: B.letterMesh }), face = T / 2 + (it.m === "raised" ? 1.2 : it.m === "sculpted" ? 1.6 : 0), none = { x: 0, y: 0, a: 0 };
    const rope = Shapes.keep(["rope", c.L.toFixed(1), it.t, lay.size].join(), () => ropeParts(it, G)), R = (B.ROPES.find(q => q[0] === it.r) || B.ROPES[0])[1], tint = n => Shapes.rgb(n.startsWith("peg") ? "#9aa0a8" : n.startsWith("loop") ? hex(B.loopColour(it)) : R);
    const parts = [{ id: "rope", kind: "scene", fixed: true, key: "rope", bake: none, pose: { ...none, s: 1 }, top: 0, face: 0, list: rope.map(([name, mesh]) => ({ name, key: Shapes.idOf(mesh), mesh, color: tint(name) })) }];
    G.seq.forEach((b, i) => {
      const L = lay.beads[i], body = L.parts[0].mesh, mask = Shapes.keep("m" + Shapes.idOf(body), () => Shapes.ofMesh([body], 2.4)), ci = +G.tg[i].split(".")[1];
      parts.push({ id: "b" + i, kind: "bead", flow: true, shy: true, key: [b.ch || b.s, b.c, b.k, b.small, b.big].join(), ...(b.letter && !b.face ? { text: "x", i: unitAt(it, ci) } : {}), top: 0, face: b.letter || b.big ? face : d * 0.3, mask, bake: none, pose: G.pose[i],
        list: L.parts.map((p, k) => ({ name: p.role + k, key: Shapes.idOf(p.mesh), mesh: p.mesh, color: Shapes.rgb(p.role === "ink" ? (it.m === "engraved" && b.letter ? Shapes.darker(hex(b.c), 0.62) : hex(b.k)) : p.role === "groove" ? Shapes.darker(hex(b.c), 0.7) : hex(b.c)) })) });
    });
    return { parts, w: 2 * c.X + 60, h: -c.low + d, unit: d * 1.6, face, low: -up - d * 0.6, high: up + 24, ground: { wallZ: -T / 2 - 5 }, reach: Math.min(700, c.X + 60), wide: true, near: 0.75, leanIn: Math.min(2.4, Math.max(1.1, c.X / 190)) };
  }

  // ---- typing: the caret follows the rope ----
  const lead = x => x.length - x.trimStart().length, unitAt = (it, ci) => lead(String(it.x)) + chars(it).slice(0, ci).join("").length;
  function line(it) {
    const G = geo(it), x = String(it.x || ""), c = chars(it), spots = [], N = G.lay.beads.length, end = it.e.length, first = G.tg.findIndex(t => t[0] !== "E");
    const edge = (i, side) => G.tail + G.lay.beads[i].at + side * (G.lay.beads[i].len / 2 + 1), stop = first >= 0 ? edge(N - end - 1, 1) : G.c.L / 2;
    for (let i = 0; i <= x.length; i++) { const j = i - lead(x); let u = 0, ci = 0; while (ci < c.length && u < j) u += c[ci++].length; const k = j < 0 ? first : G.tg.findIndex(t => t === `L.${ci}.0` || t === `G.${ci}.0`), q = G.c.at(k < 0 || ci >= c.length ? stop : edge(k, -1)); spots.push({ x: q.x, y: q.y + G.up, a: q.ang * 180 / Math.PI }); }
    return { length: x.length, point: i => spots[Math.min(i, spots.length - 1)], up: G.d * 0.56, down: G.d * 0.56, z: G.T / 2 };
  }

  // ---- changing beads ----
  const idx = id => +String(id).slice(1), bead = (it, id) => id && id[0] === "b" ? geo(it).seq[idx(id)] : null, isLetter = b => !!(b && b.letter && !b.face);
  const tokenOf = b => B.token(b.face ? { s: b.s, c: b.tc, face: true } : b), norm = t => B.token(B.parseToken(t));
  function setBead(it, i, tok) { const plain = B.sequence({ ...it, o: {} })[i]; if (!isLetter(plain) && tokenOf(plain) === tok) delete it.o[i]; else it.o[i] = tok; }
  // one bead's look, used everywhere the pattern has it: every letter, both ends, every gap
  function everywhere(it, i) {
    const G = geo(it), b = G.seq[i], [k, , j] = G.tg[i].split("."), same = t => { const q = t.split("."); return q[0][0] === k[0] && (k === "L" || q[2] === j); };
    if (k === "L") it.c = [b.c]; else (k[0] === "E" ? it.e : k === "G" ? it.g : it.b)[+j] = tokenOf(b); G.tg.forEach((t, n) => { if (same(t)) delete it.o[n]; });
  }
  const spacer = (it, i) => i >= 0 && i < geo(it).seq.length && !isLetter(geo(it).seq[i]);
  const push = (it, where, tok) => where === "ends" ? (it.e.length >= B.MAX_ENDS ? null : edit(it, t => { t.e.push(tok); })) : it.b.length >= B.MAX_SLOTS ? null : edit(it, t => { t.b.push(tok); });

  // where something held over the rope would go
  function aim(it, what, x, y) {
    const G = geo(it), from = what.id ? idx(what.id) : -1; if (!G.pose.length) return what.e ? { ends: true, words: "Add one to each end" } : null;
    let best = -1, d = 1e9; G.pose.forEach((p, i) => { if (what.id && i !== from && isLetter(G.seq[i]) !== isLetter(G.seq[from])) return; const k = Math.hypot(p.x - x, (p.y - y) * 0.6); if (k < d) { d = k; best = i; } });
    if (Math.abs(G.pose[best].y - y) > G.d * 2.6) return null;
    if (what.id) return best === from || d > G.d * 1.2 ? null : { part: "b" + best, to: best, words: isLetter(G.seq[from]) ? "Swap these letters" : "Swap these two" };
    const n = G.pose.length - 1, half = i => G.lay.beads[i].len / 2, bar = (i, side) => { const p = G.pose[i], a = p.a * Math.PI / 180, X = p.x + side * (half(i) + 1) * Math.cos(a), Y = p.y + side * (half(i) + 1) * Math.sin(a), h = G.d * 0.6; return [[X + Math.sin(a) * h, Y - Math.cos(a) * h], [X - Math.sin(a) * h, Y + Math.cos(a) * h]]; };
    if ((x < G.pose[0].x - half(0) * 0.6 || x > G.pose[n].x + half(n) * 0.6) && it.e.length < B.MAX_ENDS) return { ends: true, line: bar(x < 0 ? 0 : n, x < 0 ? -1 : 1), words: "Add one to each end" };
    if (isLetter(G.seq[best])) { const side = x < G.pose[best].x ? -1 : 1, near = spacer(it, best + side) ? best + side : spacer(it, best - side) ? best - side : -1; if (near < 0) return it.b.length < B.MAX_SLOTS && chars(it).length > 1 ? { between: true, line: bar(best, side), words: "Goes between every letter" } : null; best = near; }
    return { part: "b" + best, to: best, words: "Swap this bead" };
  }
  function land(it, what, a) {
    if (what.id) {
      const G = geo(it), i = idx(what.id), j = a.to, A = G.seq[i], Z = G.seq[j], rename = { ["b" + i]: "b" + j, ["b" + j]: "b" + i };
      if (isLetter(A)) { const c = chars(it), p = +G.tg[i].split(".")[1], q = +G.tg[j].split(".")[1], oi = it.o[i], oj = it.o[j]; [c[p], c[q]] = [c[q], c[p]]; it.x = c.join(""); delete it.o[i]; delete it.o[j]; if (oi) it.o[j] = oi; if (oj) it.o[i] = oj; }
      else { const s = tokenOf(A), t = tokenOf(Z); setBead(it, i, t); setBead(it, j, s); }
      return { rename };
    }
    if (a.part) { setBead(it, a.to, what.e); return { id: a.part }; }
    const n = geo(it).seq.length, rename = push(it, a.ends ? "ends" : "between", what.e); return rename && { rename, id: a.ends ? "b" + (n + 1) : undefined };
  }
  // tapped in the tray: it takes the place of the chosen bead, or goes on both ends
  function add(it, e, on) {
    const i = on ? idx(on) : -1, t = spacer(it, i) ? i : i >= 0 && spacer(it, i + 1) ? i + 1 : i >= 0 && spacer(it, i - 1) ? i - 1 : -1; if (t >= 0) { setBead(it, t, e); return "b" + t; }
    if (i >= 0) return push(it, "between", e) ? "b" + geo(it).tg.findIndex(t => t[0] === "B") : null;
    if (!push(it, "ends", e)) setBead(it, geo(it).seq.length - 1, e); return "b" + (geo(it).seq.length - 1);
  }
  function drop(it, id) {
    const i = idx(id), [k, c, j] = geo(it).tg[i].split("."); if (k === "L") { const w = chars(it); w.splice(+c, 1); return setWords(it, w.join("")); }
    delete it.o[i]; edit(it, t => { (k[0] === "E" ? t.e : k === "G" ? t.g : t.b).splice(+j, 1); });
  }
  // arrow keys move a bead along the rope
  function nudgeBy(it, id, dx) { const G = geo(it), i = idx(id), s = Math.sign(dx); if (!s) return null; let j = i + s; while (j >= 0 && j < G.seq.length && isLetter(G.seq[j]) !== isLetter(G.seq[i])) j += s; return j < 0 || j >= G.seq.length ? null : land(it, { id }, { to: j }); }

  // ---- pictures of beads ----
  const path = (pts, k, m) => "M" + pts.map(([x, y]) => `${(m + x * k).toFixed(1)} ${(m - y * k).toFixed(1)}`).join("L") + "Z";
  function pic(tok, px = 72) {
    const b = B.parseToken(tok), c = hex(b.c), edge = `stroke="${Shapes.darker(c, 0.72)}" stroke-width="2"`, m = px / 2, r = (m - 4) * (b.small ? 0.62 : 0.86), box = (w, h, q) => `<rect x="${m - w}" y="${m - h}" width="${w * 2}" height="${h * 2}" rx="${q}" fill="${c}" ${edge}/>`;
    if (b.big) return Shapes.svg(B.bigSvg(b, px, edge), px);
    if (b.face) return Shapes.svg(`<circle cx="${m}" cy="${m}" r="${m - 3}" fill="#f4f1ea" stroke="#cfc6b4" stroke-width="2"/><path d="${path(B.unit(b.s), px * 0.29, m)}" fill="${c}"/>`, px);
    if (B.SPACERS[b.s].kind === "flat") return Shapes.svg(`<path d="${path(B.unit(b.s), r, m)}" fill="${c}" ${edge}/>`, px);
    if (b.s === "rondelle") return Shapes.svg(`<ellipse cx="${m}" cy="${m}" rx="${r * 0.6}" ry="${r}" fill="${c}" ${edge}/>`, px);
    if (b.s === "block") return Shapes.svg(box(r * 0.85, r * 0.85, 6), px); if (b.s === "barrel") return Shapes.svg(box(r, r * 0.72, 13), px); if (b.s === "tube") return Shapes.svg(box(r, r * 0.6, 5), px);
    if (b.s === "gem") return Shapes.svg(`<polygon points="${Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) / 4 * Math.PI; return `${(m + r * Math.cos(a)).toFixed(1)},${(m + r * Math.sin(a)).toFixed(1)}`; }).join(" ")}" fill="${c}" ${edge}/><path d="M${m - r * 0.45} ${m}h${r * 0.9}" ${edge}/>`, px);
    const rib = [0.45, -0.45].map(q => `M${m + r * q} ${m - r * 0.88}Q${m + r * q * 1.7} ${m} ${m + r * q} ${m + r * 0.88}`).join("");
    return Shapes.svg(`<circle cx="${m}" cy="${m}" r="${r}" fill="${c}" ${edge}/>` + (b.s === "ball" ? `<circle cx="${m - r * 0.35}" cy="${m - r * 0.35}" r="${r * 0.18}" fill="#fff" opacity=".6"/>` : `<path d="M${m} ${m - r + 1}V${m + r - 1}${rib}" fill="none" ${edge}/>`), px);
  }
  const TINT = { ball: "Latte", rondelle: "Terracotta", ribbed: "Sage", gem: "Dusty Pink", block: "Caramel", barrel: "Mustard", tube: "Pastel Rose", pumpkin: "Orange", heart: "Coral", star: "Yellow", flower: "Baby Pink", cloud: "White", balloon: "Red", tree: "Green", bauble: "Red", snowflake: "White", cane: "White", ginger: "Caramel" };
  const all = Object.keys(B.SPACERS), isFlat = s => B.SPACERS[s].kind === "flat", onlyBig = s => B.SPACERS[s].only === "big", tok = (s, end = "") => norm(`${s}.${known(TINT[s])}${end}`);
  const GROUPS = [["Round beads", all.filter(s => !isFlat(s)).map(s => tok(s))], ["Shapes", all.filter(s => isFlat(s) && !onlyBig(s)).map(s => tok(s))], ["Chunky shapes, as big as the letters", all.filter(isFlat).map(s => tok(s, ".c"))], ["Pictures on a letter bead", all.filter(s => isFlat(s) && !onlyBig(s)).map(s => tok(s, ".p"))], ["Small beads", all.filter(s => !onlyBig(s)).map(s => tok(s, ".s"))]];
  const nameOf = t => { const b = B.parseToken(t), n = B.SPACERS[b.s].label; return b.small ? `Small ${n.toLowerCase()}` : b.big ? `Chunky ${n.toLowerCase()}` : b.face ? `${n} picture` : n; };
  const trayItems = () => GROUPS.flatMap(([group, list]) => list.map(e => ({ e, name: nameOf(e), img: pic(e), group })));

  // ---- toolbars ----
  const sizePanel = it => ({ type: "choice", label: "Size", items: Object.entries(B.SIZES).map(([v, s]) => ({ v, text: s.label, small: `${s.say} · ${Shapes.money(priceOf({ ...it, z: v }))}` })), get: () => it.z, set: (t, v) => { t.z = v; }, geo: true });
  function tools(it, id) {
    const b = bead(it, id), i = idx(id), C = B.COLOURS, cur = () => geo(it).seq[i] || b; if (!b) return [];
    if (isLetter(b)) return [
      { id: "edit", label: "Type", icon: ICON.edit, act: "edit" },
      { id: "colour", label: "Bead", dot: hex(b.c), panel: [{ type: "colours", label: "This bead", list: C, get: () => cur().c, set: (t, v) => { const p = B.sequence({ ...t, o: {} })[i]; if (p.c === v) delete t.o[i]; else t.o[i] = v; } }, ...(chars(it).length > 1 ? [{ type: "button", text: "Use on every letter bead", set: t => everywhere(t, i) }] : [])] },
      it.m !== "engraved" && { id: "ink", label: "Letters", dot: hex(it.k), panel: [{ type: "colours", label: "All the letters", list: C, get: () => it.k, set: (t, v) => { t.k = v; } }] },
      { id: "font", label: "Font", icon: ICON.font, panel: [{ type: "fonts", groups: Shapes.groups(B.FONT_KEYS), sample: it.x.trim() || "Name", get: () => it.f, set: (t, v) => { t.f = v; }, geo: true }] },
      { id: "shape", label: "Style", icon: ICON.shape, panel: [{ type: "choice", label: "Letter beads", items: Object.entries(B.LETTER_SHAPES).map(([v, text]) => ({ v, text })), get: () => it.s, set: (t, v) => { t.s = v; }, geo: true }, { type: "choice", label: "Lettering", items: Object.entries(B.LETTERING).map(([v, l]) => ({ v, text: l.label, small: l.hint })), get: () => it.m, set: (t, v) => { t.m = v; }, geo: true }] },
      { id: "size", label: "Size", icon: ICON.size, panel: [sizePanel(it)] }, { id: "delete", label: "Remove", act: "delete" }].filter(Boolean);
    const p = B.parseToken(tokenOf(b)), as = s => B.token({ s, c: p.c, small: p.small && !onlyBig(s), face: p.face && isFlat(s), big: onlyBig(s) || (p.big && isFlat(s)), k: p.k }), now = t => B.parseToken(tokenOf(geo(t).seq[i])), kind = p.big ? "c" : p.face ? "p" : p.small ? "s" : "";
    return [
      { id: "shape", label: "Swap", icon: ICON.shape, panel: [{ type: "grid", label: "Swap the bead", items: all.map(s => ({ v: s, title: B.SPACERS[s].label, img: pic(as(s)) })), get: () => p.s, set: (t, s) => setBead(t, i, as(s)), geo: true }] },
      { id: "colour", label: "Colour", dot: hex(p.c), panel: [{ type: "colours", list: C, get: () => now(it).c, set: (t, v) => setBead(t, i, B.token({ ...now(t), c: v })) }] },
      p.big && ["cane", "ginger", "tree"].includes(p.s) && { id: "detail", label: "Detail", dot: hex(p.k), panel: [{ type: "colours", label: "Detail", list: C, get: () => now(it).k, set: (t, v) => setBead(t, i, B.token({ ...now(t), k: v })) }] },
      !onlyBig(p.s) && { id: "size", label: "Kind", icon: ICON.size, panel: [{ type: "choice", label: "How it's made", items: [["", "Full size", ""], ["s", "Small", ""], ...(isFlat(p.s) ? [["p", "A picture on a bead", "Matches the letter beads"], ["c", "Chunky", "As big as the letters"]] : [])].map(([v, text, small]) => ({ v, text, small })), get: () => kind, set: (t, v) => setBead(t, i, B.token({ ...p, small: v === "s", face: v === "p", big: v === "c" })), geo: true }] },
      b.custom && { id: "every", label: { E: "Both ends", G: "Every space", B: "Every gap" }[geo(it).tg[i][0]], icon: ICON.all, act: "run", run: t => everywhere(t, i) }, { id: "delete", label: "Remove", act: "delete" }].filter(Boolean);
  }
  // the ready-made styles, each as three beads on a rope
  const theme = id => { const p = B.PRESETS[id], c = t => hex(known(B.parseToken(t || "ball.White").c)); return Shapes.svg(`<path d="M2 36h92" stroke="#d8c9a8" stroke-width="4"/><circle cx="13" cy="36" r="11" fill="${c(p.e[1] || p.e[0])}" stroke="#0002"/><circle cx="83" cy="36" r="11" fill="${c(p.e[0])}" stroke="#0002"/><circle cx="48" cy="36" r="23" fill="${hex(known(p.c[0]))}" stroke="#0002" stroke-width="1.500"/><path d="M39 47 48 25l9 22M42.500 40h11" fill="none" stroke="${hex(known(p.k))}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`, 96, 72); };
  let themes = null;
  const usePanel = it => [{ type: "grid", named: true, label: "Pick a style, then change anything", items: themes || (themes = Object.entries(B.PRESETS).map(([v, p]) => ({ v, title: p.label, img: theme(v) }))), get: () => it.p, set: (t, v) => { Object.assign(t, B.fromPreset(v, t.x), { z: t.z }); }, geo: true }, sizePanel(it),
    { type: "choice", label: "Rope", items: B.ROPES.map(([v]) => ({ v, text: v })), get: () => it.r, set: (t, v) => { t.r = v; } }, { type: "choice", label: "The ends", items: Object.entries(B.ENDS).map(([v, text]) => ({ v, text })), get: () => it.t, set: (t, v) => { t.t = v; }, geo: true }];

  const priceOf = it => Math.round(B.price(it) * 100);
  return { base: null, storeKey: "rt3d-v2-beads", view: { yaw: 0.16, pitch: 0.1 }, spin: 0.9, init: () => Shapes.loadFonts(B.FONT_KEYS), colours: () => B.COLOURS,
    blank: () => B.fromPreset("natural", ""), starter: () => B.fromPreset("babygirl", "POPPY"), another: it => ({ ...copy(it), x: "", o: {} }), tidy: it => B.clean(it, F),
    encode: (n, g) => B.encode({ n, g }, F), decode: async text => { const d = await B.decode(text, F); return { n: d.n, items: d.g.slice(0, 10) }; },
    build, poseOf, has: (it, id) => !!bead(it, id), line, fieldOf: () => "x", setText: (it, f, v) => setWords(it, v), trim: it => { it.x = it.x.trim(); }, textMax: B.MAX_CHARS, missing: it => it.x.trim() ? null : { field: "x", label: "Name" },
    aim, land, add, drop, nudgeBy, trayItems, tools, usePanel, useName: it => B.PRESETS[it.p] ? B.PRESETS[it.p].label : "Your own", nameFor: (it, id) => { const b = bead(it, id); return !b ? "The bead" : isLetter(b) ? `The letter ${b.ch}` : `The ${nameOf(tokenOf(b)).toLowerCase()} bead`; },
    priceOf, sku: it => B.sku(it), money: Shapes.money, describe: it => B.describe(it), label: it => it.x.trim() || "New garland",
    words: { another: "+ Another garland", added: "Another garland, in the same style. Type its words", gone: "Garland removed", add: n => `Add a ${n.toLowerCase()} bead`, shy: "Drop it on another bead to swap them", full: "That's as many as fit between letters", type: "The words on the garland" } };
})();
