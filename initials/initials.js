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
  // GAP: the fit of the name in its pocket. 0.2 mm is proven: the user's first print (order 1001, Blair on a B, printed
  // face up with the pocket as a negative part) was "a good fit" (2026-11-18). The 0.275 mm they gave is the support's top
  // gap under the pocket's ceiling, set in Initials Studio, not this.
  const POCKET = 1.5, GAP = 0.2, PLATE = 4.5, STEP = 0.2;   // STEP: the bevel's step in print, one 0.2 mm layer
  // The script fonts whose letters really join up when a word is set normally (measured 2026-11-17 over 12 names). Brush
  // script (Kaushan), Neat script (Satisfy) and Soft script (Courgette) were on this list, but their letters sit about a
  // tenth of a letter apart everywhere: tied together with bars they looked deformed (the user's Blair print), and
  // squeezed up they'd crash. They now come on a backing like the other fonts.
  const JOINED = ["pacifico", "lobster", "yellowtail", "script"];   // font keys (code.js)
  // A script name with a space or an icon in it has a gap no script can run across, so it comes on a backing too.
  // A one-word script name has no backing, and any piece of it that doesn't touch the rest (a capital that stops short
  // of the next letter, the dot on an i, an accent) is joined on with a short bridge (join), so it's always one piece.
  const gappy = x => /\s/.test(x) || (typeof Emotes !== "undefined" && Emotes.split(x).some(ch => Emotes.find(ch)));
  // A second line under the name (2026-12-04, the user's pick from mafagrafos's sign maker: a date, "est. 2026", a
  // surname) is separate from the name, so a name with one always comes on a backing that holds both lines.
  const line2 = it => String(it.x || "").trim() ? String(it.x2 || "").trim() : "";
  const backing = it => { const x = String(it.x || "").trim(); return !!x && (!JOINED.includes(it.f) || gappy(x) || !!line2(it)); };
  // n2: the second line's capitals as a % of the name's
  const LIMITS = { ns: [8, 45], px: [-60, 60], py: [-50, 50], a: [-45, 45], n2: [30, 80] };
  const DEFAULTS = { ns: 17, px: 0, py: 0, a: 0, n2: 50 };
  const LINE2_FONT = "poppins";
  // Charms (2026-12-04, from the same reel: hearts, stars, a dinosaur on the letter): up to MAX_CHARMS of the shared
  // icons (emotes.js) per letter, each a little "sticker": the icon raised in its colour on an edge of its own colour
  // (the icon grown by CHARM.edge, so a paw's toes or a smiley's eyes stay one piece). Like the name, each prints as its
  // own piece and glues into a pocket of its shape cut into the letter's face. s: size (% of the letter's height), x / y:
  // its middle (% of the letter's width / height from the letter's middle, right and up +), a: tilt (degrees).
  const MAX_CHARMS = 6;   // 3 until 2026-12-06; the birth set alone is four, plus a teddy
  const CHARM = { edge: 0.09, minEdge: 1.6, plate: 3 };   // edge: share of the charm's size; plate: the edge's height off the face (mm)
  // ---- the charm set (2026-12-05): RT3D's own playful charms, drawn chunky enough to print at 1 cm and up ----
  // Each is drawn in a 100 x 100 box as steps: "f" fill, "s" stroke (round ends, in the same colour), and "xf"/"xs" the
  // same but cutting away (the edge colour shows through a cut, like a sticker). Later fills can add back over a cut.
  const ci = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const el2 = (x, y, rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
  const rr = (x, y, w, h, r) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
  const pg = pts => "M" + pts.map(p => p.join(" ")).join("L") + "Z";
  const around = (n, cx, cy, r, a0 = -90) => Array.from({ length: n }, (_, i) => { const a = (a0 + i * 360 / n) * Math.PI / 180; return [+(cx + r * Math.cos(a)).toFixed(1), +(cy + r * Math.sin(a)).toFixed(1)]; });
  const starPts = (cx, cy, R, r) => around(10, cx, cy, 1).map(([x, y], i) => { const k = i % 2 ? r : R; return [+(cx + (x - cx) * k).toFixed(1), +(cy + (y - cy) * k).toFixed(1)]; });
  const face = (y, dx = 9, smile = 6) => [["xf", ci(50 - dx, y, 4.5)], ["xf", ci(50 + dx, y, 4.5)], ["xs", `M${50 - smile - 2} ${y + 9}Q50 ${y + 9 + smile} ${50 + smile + 2} ${y + 9}`, 5]];
  const CHARMS = {
    heart: { name: "Heart", d: [["f", "M50 90C20 68 7 52 7 34C7 19 18 9 31 9C40 9 46 14 50 21C54 14 60 9 69 9C82 9 93 19 93 34C93 52 80 68 50 90Z"], ["xs", "M23 33Q24 23 33 21", 7]] },
    flower: { name: "Flower", d: [...around(5, 50, 50, 27).map(([x, y]) => ["f", ci(x, y, 19)]), ["f", ci(50, 50, 18)],
      ...around(5, 50, 50, 1, -54).map(([x, y]) => ["xs", `M${50 + (x - 50) * 22} ${50 + (y - 50) * 22}L${50 + (x - 50) * 50} ${50 + (y - 50) * 50}`, 5]), ["xs", ci(50, 50, 15), 6]] },
    star: { name: "Star", d: [["f", pg(starPts(50, 54, 40, 19))], ["s", pg(starPts(50, 54, 40, 19)), 10], ...face(50, 8, 5)] },
    rainbow: { name: "Rainbow", d: [["s", "M20 70A30 30 0 0 1 80 70", 32], ["xs", "M25 70A25 25 0 0 1 75 70", 4.5], ["xs", "M15 70A35 35 0 0 1 85 70", 4.5],
      ["f", rr(3, 70, 36, 18, 9)], ["f", ci(16, 70, 11)], ["f", ci(28, 68, 10)], ["f", rr(61, 70, 36, 18, 9)], ["f", ci(84, 70, 11)], ["f", ci(72, 68, 10)]] },
    butterfly: { name: "Butterfly", d: [["f", ci(29, 38, 21)], ["f", ci(71, 38, 21)], ["f", ci(33, 69, 15)], ["f", ci(67, 69, 15)], ["f", rr(43, 26, 14, 54, 7)],
      ["xs", "M41 32L41 74", 4], ["xs", "M59 32L59 74", 4], ["xf", ci(27, 36, 7)], ["xf", ci(73, 36, 7)], ["xf", ci(32, 70, 5)], ["xf", ci(68, 70, 5)],
      ["s", "M47 27Q42 14 34 11", 5], ["s", "M53 27Q58 14 66 11", 5], ["f", ci(33, 10, 5.5)], ["f", ci(67, 10, 5.5)]] },
    cloud: { name: "Cloud", d: [["f", ci(31, 58, 20)], ["f", ci(52, 43, 25)], ["f", ci(73, 57, 19)], ["f", rr(11, 54, 80, 28, 14)], ...face(58, 10, 5)] },
    moon: { name: "Moon", d: [["f", ci(46, 52, 40)], ["xf", ci(66, 40, 32)], ["xs", "M24 50Q29 55 34 50", 4.5],
      ["f", pg([[80, 58], [84, 70], [96, 74], [84, 78], [80, 90], [76, 78], [64, 74], [76, 70]])], ["s", pg([[80, 58], [84, 70], [96, 74], [84, 78], [80, 90], [76, 78], [64, 74], [76, 70]]), 3]] },
    sun: { name: "Sun", d: [["f", ci(50, 50, 27)], ...around(8, 50, 50, 1, -90).map(([x, y]) => ["s", `M${50 + (x - 50) * 35} ${50 + (y - 50) * 35}L${50 + (x - 50) * 44} ${50 + (y - 50) * 44}`, 10]), ...face(46, 9, 6)] },
    crown: { name: "Crown", d: [["f", pg([[13, 80], [13, 36], [32, 54], [50, 26], [68, 54], [87, 36], [87, 80]])], ["s", pg([[13, 80], [13, 36], [32, 54], [50, 26], [68, 54], [87, 36], [87, 80]]), 8],
      ["f", ci(13, 30, 8)], ["f", ci(50, 19, 8)], ["f", ci(87, 30, 8)], ["xs", "M16 67L84 67", 5], ["xf", ci(50, 51, 6)], ["xf", ci(30, 74, 0.1)]] },
    paw: { name: "Paw", d: [["f", el2(50, 67, 25, 21)], ["f", el2(20, 42, 10, 12)], ["f", el2(39, 24, 10, 12)], ["f", el2(61, 24, 10, 12)], ["f", el2(80, 42, 10, 12)]] },
    dino: { name: "Dinosaur", d: [["f", el2(46, 62, 30, 20)], ["s", "M68 56L78 44", 18], ["f", ci(82, 38, 14)], ["s", "M20 62Q8 60 5 46", 12],
      ["f", rr(28, 68, 13, 22, 5)], ["f", rr(52, 68, 13, 22, 5)],
      ...[[[27, 46], [34, 30], [41, 44]], [[41, 43], [48, 27], [55, 42]], [[55, 44], [62, 31], [67, 48]]].flatMap(t => [["f", pg(t)], ["s", pg(t), 5]]), ["xf", ci(85, 35, 3.6)]] },
    // a football: the middle patch cut out, a seam from each corner that forks to the rim
    ball: { name: "Football", d: [["f", ci(50, 50, 43)], ["xf", pg(around(5, 50, 50, 15))], ["xs", pg(around(5, 50, 50, 15)), 3],
      ...[0, 1, 2, 3, 4].flatMap(i => { const t = (-90 + i * 72) * Math.PI / 180, at = (r, u) => `${(50 + r * Math.cos(u)).toFixed(1)} ${(50 + r * Math.sin(u)).toFixed(1)}`;
        return [["xs", `M${at(15, t)}L${at(29, t)}`, 4], ["xs", `M${at(29, t)}L${at(45, t - 0.42)}`, 4], ["xs", `M${at(29, t)}L${at(45, t + 0.42)}`, 4]]; })] },
    balloon: { name: "Balloon", d: [["f", el2(50, 40, 31, 35)], ["f", pg([[42, 80], [58, 80], [50, 72]])], ["s", pg([[42, 80], [58, 80], [50, 72]]), 5], ["s", "M50 82Q42 89 49 96", 5], ["xs", "M33 31Q35 20 45 16", 6]] },
    bow: { name: "Bow", d: [["f", pg([[50, 46], [13, 24], [9, 72]])], ["s", pg([[50, 46], [13, 24], [9, 72]]), 12], ["f", pg([[50, 46], [87, 24], [91, 72]])], ["s", pg([[50, 46], [87, 24], [91, 72]]), 12],
      ["f", pg([[44, 56], [30, 90], [44, 84]])], ["s", pg([[44, 56], [30, 90], [44, 84]]), 6], ["f", pg([[56, 56], [70, 90], [56, 84]])], ["s", pg([[56, 56], [70, 90], [56, 84]]), 6],
      ["xs", "M40 47L20 36L18 60Z", 5], ["xs", "M60 47L80 36L82 60Z", 5], ["xf", rr(39, 35, 22, 24, 9)], ["f", rr(42, 38, 16, 18, 7)]] },
    bunny: { name: "Bunny", d: [["f", ci(50, 63, 27)], ["f", el2(37, 25, 10, 23)], ["f", el2(63, 25, 10, 23)], ["xf", el2(37, 26, 4.5, 14)], ["xf", el2(63, 26, 4.5, 14)],
      ["xf", ci(40, 60, 4.5)], ["xf", ci(60, 60, 4.5)], ["xf", el2(50, 70, 4.5, 3.6)]] },
    cupcake: { name: "Cupcake", d: [["f", pg([[24, 62], [76, 62], [68, 93], [32, 93]])], ["s", pg([[24, 62], [76, 62], [68, 93], [32, 93]]), 6],
      ["f", ci(30, 55, 14)], ["f", ci(50, 46, 18)], ["f", ci(70, 55, 14)], ["f", rr(16, 50, 68, 17, 8)], ["f", ci(50, 22, 9)], ["s", "M51 14Q54 6 61 4", 4.5],
      ["xs", "M20 66L80 66", 4.5], ["xs", "M40 71L42 88", 4], ["xs", "M50 71L50 89", 4], ["xs", "M60 71L58 88", 4]] },
    // ---- 2026-12-06: the birth set (charms that carry the customer's own words, cut through so the edge colour shows)
    // and more animals, from a birth keepsake letter reel. text: { box: [x, y, w, h] in the 100 box, lines: 1 | 2 (two
    // breaks at the last space), turn: -90 to read up the charm, def: what it says until it's changed, max: longest } ----
    calendar: { name: "Date", text: { box: [16, 40, 68, 42], lines: 2, def: "6 July 2026", max: 14, label: "Date" },
      d: [["f", rr(8, 18, 84, 74, 12)], ["f", rr(22, 6, 13, 24, 6.5)], ["f", rr(65, 6, 13, 24, 6.5)], ["xs", "M12 35L88 35", 4.5], ["xf", ci(28.5, 24, 2.6)], ["xf", ci(71.5, 24, 2.6)]] },
    clock: { name: "Time", text: { box: [28, 40, 44, 34], lines: 2, def: "2:49 pm", max: 8, label: "Time" },
      d: [["f", ci(25, 25, 12)], ["f", ci(75, 25, 12)], ["s", "M30 84L21 94", 9], ["s", "M70 84L79 94", 9], ["f", rr(44, 9, 12, 12, 4)], ["f", ci(50, 57, 35)], ["xs", ci(50, 57, 30), 3.5]] },
    feet: { name: "Footprints", text: { box: [14, 69, 72, 21], lines: 1, def: "3.25 kg", max: 9, label: "Weight" },
      d: [["f", rr(6, 6, 88, 88, 18)],
        // each foot: a wide ball, a waist and a heel, with its toes in a row from the big toe on the inside
        ...[[35, -1], [65, 1]].flatMap(([x, m]) => [["xf", el2(x, 36, 9.5, 10)], ["xf", rr(x - 6.5, 36, 13, 18, 6)], ["xf", el2(x - m, 54, 7, 8.5)],
          ...[[-5, 21, 3.8], [2, 19.5, 2.8], [7.5, 21.5, 2.4], [11, 25.5, 2.1]].map(([dx, y, r]) => ["xf", ci(x + dx * m, y, r)])])] },
    ruler: { name: "Ruler", text: { box: [44, 12, 22, 74], lines: 1, turn: -90, def: "51 cm", max: 7, label: "Length" },
      d: [["f", rr(30, 3, 40, 94, 9)], ...[12, 20, 28, 36, 44, 52, 60, 68, 76, 84].map((y, i) => ["xs", `M30 ${y}L${i % 2 ? 37 : 41} ${y}`, 3])] },
    teddy: { name: "Teddy", d: [["f", ci(31, 15, 10)], ["f", ci(69, 15, 10)], ["f", ci(50, 33, 21)], ["f", el2(50, 70, 25, 22)], ["f", ci(25, 59, 9.5)], ["f", ci(75, 59, 9.5)],
      ["f", ci(34, 88, 10)], ["f", ci(66, 88, 10)], ["xf", ci(31, 15, 4.5)], ["xf", ci(69, 15, 4.5)], ["xf", ci(42, 30, 3.2)], ["xf", ci(58, 30, 3.2)], ["xf", el2(50, 40, 4.5, 3.4)],
      ["xs", "M44 49Q50 54 56 49", 3], ["xf", "M50 85C38 77 34 71 34 65C34 60 38 57 42 57C46 57 48 59 50 62C52 59 54 57 58 57C62 57 66 60 66 65C66 71 62 77 50 85Z"]] },
    elephant: { name: "Elephant", d: [["f", el2(42, 58, 31, 23)], ["f", ci(70, 42, 19)], ["s", "M84 48Q95 64 86 80", 10], ["f", rr(18, 66, 13, 26, 6)], ["f", rr(48, 66, 13, 26, 6)],
      ["s", "M12 52L5 64", 4.5], ["xs", el2(60, 45, 10, 14), 4], ["xf", ci(76, 37, 3.2)]] },
    puppy: { name: "Puppy", d: [["f", el2(50, 77, 22, 18)], ["f", ci(40, 91, 7)], ["f", ci(60, 91, 7)], ["f", ci(50, 42, 24)], ["f", el2(25, 47, 9, 18)], ["f", el2(75, 47, 9, 18)],
      ["xs", "M33 31Q29 46 33 61", 3.5], ["xs", "M67 31Q71 46 67 61", 3.5], ["xf", ci(41, 40, 3.5)], ["xf", ci(59, 40, 3.5)], ["xf", el2(50, 50, 5, 4)], ["xs", "M44 56Q50 60 56 56", 3],
      ["f", pg([[72, 16], [61, 8], [61, 24]])], ["s", pg([[72, 16], [61, 8], [61, 24]]), 5], ["f", pg([[72, 16], [83, 8], [83, 24]])], ["s", pg([[72, 16], [83, 8], [83, 24]]), 5], ["xf", ci(72, 16, 2)]] },
    fawn: { name: "Fawn", d: [["s", "M40 32L33 11", 5], ["s", "M36 21L27 16", 4], ["s", "M60 32L67 11", 5], ["s", "M64 21L73 16", 4], ["f", el2(22, 42, 14, 8)], ["f", el2(78, 42, 14, 8)],
      ["f", ci(50, 50, 23)], ["f", el2(50, 67, 13, 11)], ["xf", el2(22, 42, 7, 3.5)], ["xf", el2(78, 42, 7, 3.5)], ["xf", ci(41, 49, 3.5)], ["xf", ci(59, 49, 3.5)], ["xf", el2(50, 66, 5, 3.6)],
      ["xf", ci(36, 60, 2)], ["xf", ci(64, 60, 2)]] },
    sunrise: { name: "Sunrise", d: [["f", ci(50, 50, 45)], ["xs", ci(50, 50, 38.5), 4], ["xs", "M20 62L80 62", 4], ["xs", "M33 62A17 17 0 0 1 67 62", 4.5],
      ...[-160, -125, -90, -55, -20].map(a => { const r = a * Math.PI / 180; return ["xs", `M${(50 + 23 * Math.cos(r)).toFixed(1)} ${(62 + 23 * Math.sin(r)).toFixed(1)}L${(50 + 30 * Math.cos(r)).toFixed(1)} ${(62 + 30 * Math.sin(r)).toFixed(1)}`, 4]; }),
      ["xs", "M31 72L69 72", 4], ["xs", "M40 81L60 81", 4]] },
    sparkles: { name: "Sparkles", d: [[40, 58, 34, 9], [76, 24, 18, 5], [78, 74, 14, 4]].flatMap(([x, y, R, r]) => { const p = pg(around(8, x, y, 1).map(([px, py], i) => [+(x + (px - x) * (i % 2 ? r : R)).toFixed(1), +(y + (py - y) * (i % 2 ? r : R)).toFixed(1)])); return [["f", p], ["s", p, 4]]; }) },
  };
  // the font for a charm's words: Poppins ExtraBold, under whichever name this window has it (the designer loads it as
  // "Poppins" at weight 800, Initials Studio from its file as "Poppins ExtraBold")
  let charmFace = null;
  const charmFont = px => {
    if (!charmFace) {
      const g = document.createElement("canvas").getContext("2d"), t = "0123 kg cm", works = css => ["monospace", "serif"].some(fb => { g.font = `40px ${fb}`; const a = g.measureText(t).width; g.font = `${css}, ${fb}`; return g.measureText(t).width !== a; });
      const face = works('800 40px "Poppins"') ? ["800 ", "Poppins"] : works('40px "Poppins ExtraBold"') ? ["", "Poppins ExtraBold"] : null;
      if (!face) return `800 ${px}px "Poppins", sans-serif`;   // not loaded yet: try again next time
      charmFace = face;
    }
    return `${charmFace[0]}${px}px "${charmFace[1]}", sans-serif`;
  };
  const charmText = (e, t) => { const c = CHARMS[e]; if (!c || !c.text) return ""; const s = String(t ?? c.text.def).replace(/\s+/g, " ").trim().slice(0, c.text.max); return s; };
  const charmOf = e => CHARMS[e] || null;
  const isCharm = e => !!charmOf(e) || (typeof Emotes !== "undefined" && !!Emotes.find(e));
  const charmName = e => { const c = charmOf(e); if (c) return c.name; const m = typeof Emotes !== "undefined" ? Emotes.find(e) : null; return m ? m.name : "Charm"; };
  // draws a charm filling a size x size square with its top-left at (x, y), in the current fill colour. Cuts need a
  // picture of their own, so a charm is drawn on a scratch canvas and then copied on.
  const pathCache = new Map();
  const path2d = d => { let p = pathCache.get(d); if (!p) pathCache.set(d, p = new Path2D(d)); return p; };
  function drawCharm(g, e, x, y, size, t) {
    const c = charmOf(e);
    if (!c) { if (typeof Emotes !== "undefined" && Emotes.find(e)) Emotes.draw(g, Emotes.find(e), x, y, size); return; }
    const px = Math.max(8, Math.ceil(size * Math.max(Math.hypot(g.getTransform().a, g.getTransform().b), 1) * 1.02));
    const cv = document.createElement("canvas"); cv.width = cv.height = px;
    const s = cv.getContext("2d"); s.scale(px / 100, px / 100); s.fillStyle = s.strokeStyle = g.fillStyle; s.lineCap = s.lineJoin = "round";
    for (const [op, d, w] of c.d) {
      s.globalCompositeOperation = op[0] === "x" ? "destination-out" : "source-over";
      if (op.endsWith("f")) s.fill(path2d(d)); else { s.lineWidth = w; s.stroke(path2d(d)); }
    }
    // the charm's words, cut through like the other details, as big as fit the box
    const words = charmText(e, t);
    if (words) {
      const [bx, by, bw, bh] = c.text.box, turned = !!c.text.turn, W = turned ? bh : bw, H = turned ? bw : bh;
      const sp = c.text.lines === 2 ? words.lastIndexOf(" ") : -1, cut = c.text.lines === 2 && sp < 0 ? Math.max(words.lastIndexOf("/"), words.lastIndexOf("."), words.lastIndexOf("-")) : -1;
      const rows = sp > 0 ? [words.slice(0, sp), words.slice(sp + 1)] : cut > 0 && cut < words.length - 1 ? [words.slice(0, cut + 1), words.slice(cut + 1)] : [words];
      let fs = H / rows.length / 0.95;
      s.font = charmFont(100); const wide = Math.max(...rows.map(r => s.measureText(r).width)) / 100;
      fs = Math.min(fs, W / Math.max(wide, 0.01));
      s.save(); s.globalCompositeOperation = "destination-out"; s.translate(bx + bw / 2, by + bh / 2); if (turned) s.rotate(c.text.turn * Math.PI / 180);
      s.font = charmFont(fs); s.textAlign = "center"; s.textBaseline = "middle";
      rows.forEach((r, i) => s.fillText(r, 0, (i - (rows.length - 1) / 2) * fs * 0.98));
      s.restore();
    }
    g.drawImage(cv, x, y, size, size);
  }
  // a little picture of a charm for buttons: the icon in colour k on its edge in colour b, like the printed piece
  function charmIcon(e, px, k, b, t) {
    const cv = document.createElement("canvas"); cv.width = cv.height = px;
    const g = cv.getContext("2d"), pad = px * 0.12, size = px - 2 * pad;
    const ic = document.createElement("canvas"); ic.width = ic.height = px;
    const h = ic.getContext("2d"); h.fillStyle = b; drawCharm(h, e, pad, pad, size, t);
    // the edge: the icon's shape grown outwards (copies around a ring), then the icon on top
    const grow = Math.max(1.5, size * CHARM.edge);
    for (let a = 0; a < 16; a++) g.drawImage(ic, Math.cos(a * Math.PI / 8) * grow, Math.sin(a * Math.PI / 8) * grow);
    g.drawImage(ic, 0, 0);
    h.clearRect(0, 0, px, px); h.globalCompositeOperation = "source-over"; h.fillStyle = k; drawCharm(h, e, pad, pad, size, t);
    g.drawImage(ic, 0, 0);
    return cv.toDataURL();
  }
  const CHARM_LIMITS = { s: [8, 40], x: [-70, 70], y: [-60, 60], a: [-45, 45] };
  const CHARM_DEFAULTS = { s: 20, x: 30, y: 30, a: 0 };
  // Stands on its own (2026-12-04, the reel's "corte da base"): the bottom of the letter is cut flat, at least
  // FREE.cut mm and up to FREE.most of its height, until the flat reaches FREE.span of its width, and the letter is
  // FREE.depth of its height thick (in place of DEPTH) so it stands steady on a shelf with no base.
  // (span: first 0.4 and 30 mm, which cut 17 mm off a Modern bold V; the thicker letter does most of the steadying, so
  // a quarter of its width or 25 mm is enough of a flat. First guesses until a test print.)
  const FREE = { cut: 2, most: 0.14, span: 0.25, minSpan: 25, depth: 0.16 };
  // the capital is a capital letter, a number or &, never in a script or handwritten font, and not in the fonts that look
  // thin, fussy or gimmicky as a big bevelled letter (trimmed 2026-11-17 at the user's call, from a sheet of all of them;
  // they're all still offered for the name)
  const LETTER_SKIP = ["Stanley style", "Tall and clean", "Varsity", "Army stencil", "Rounded", "Bubblegum", "Comic book", "Western", "Old English", "Spooky", "Pixel game", "Space age"];
  const letterFont = f => !!f && f.group !== "Script and handwritten" && !LETTER_SKIP.includes(f.label);
  const clamp = (v, [lo, hi], d) => Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d;
  // The big piece: one letter (or & and the like), or a number up to two digits (2026-11-18, for cake and table toppers:
  // ages like 21 or 50 are one piece). Typing that starts with a digit is a number.
  const bigText = s => { const t = String(s || "").trim(); if (/^\d/.test(t)) return t.replace(/\D/g, "").slice(0, 2); return [...t.toUpperCase()][0] || ""; };
  const firstChar = bigText;   // (the old name, still used by the pages)

  // the ink of some text at a font size: how far it reaches left, right, up and down from where it's drawn. spacing: extra
  // space between characters, as a share of the font size (negative closes them up)
  function ink(ch, font, em, spacing = 0) {
    const [weight, family] = String(font).includes("|") ? String(font).split("|") : ["", font];
    const g = document.createElement("canvas").getContext("2d");
    g.font = `${weight ? weight + " " : ""}${em}px "${family}"`;
    if ("letterSpacing" in g) g.letterSpacing = spacing * em + "px";
    const m = g.measureText(ch);
    return { css: g.font, spacing: spacing * em, l: m.actualBoundingBoxLeft, r: m.actualBoundingBoxRight, up: m.actualBoundingBoxAscent, down: m.actualBoundingBoxDescent };
  }
  // Two digits must print as one piece: close them up, a hundredth of the font size at a time (at most a third), until
  // they touch. Most heavy fonts need a little; a 1 next to round digits needs more. Remembered per font and number.
  const spacings = new Map();
  function bigSpacing(text, font) {
    if (text.length < 2) return 0;
    const key = font + "|" + text;
    if (spacings.has(key)) return spacings.get(key);
    let found = -0.33;
    for (let k = 0; k <= 33; k++) {
      const c = document.createElement("canvas"); c.width = 360; c.height = 180;
      const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#fff";
      const i = ink(text, font, 120, -k / 100); g.font = i.css; if ("letterSpacing" in g) g.letterSpacing = i.spacing + "px";
      g.textBaseline = "alphabetic"; g.fillText(text, 180 - (i.r - i.l) / 2, 90 + (i.up - i.down) / 2);
      // first touch is only a hairline, which can break apart at the real size: close up 3% more for a solid join
      if (bigPieces(c) <= 1) { found = -Math.min(33, k + 3) / 100; break; }
    }
    spacings.set(key, found);
    return found;
  }

  // Joins every separate piece of a white-on-black picture into one: the biggest piece is the start, and the nearest
  // loose piece is tied to what's joined so far by a round-ended bar wpx dots wide between their closest points, until
  // none are left. Returns how many bars it drew.
  // Small marks that sit straight above a letter (the dot on an i or j, an accent) are left off instead (2026-11-17: tied
  // down onto the i's stem they made it a tall lumpy stroke that the user called deformed; script name cut-outs usually
  // leave the dot off). "Straight above" is judged in the name's own frame, so a tilted name works too (angle, degrees).
  // But a mark that sits wholly on the capital (under: the capital's picture; facePx: how far in from its edge, in dots,
  // all of the mark must be) is kept as it is, a little piece of its own that glues into a pocket of its own, not tied on
  // (2026-11-20: the user's "Rubianna" showed no dot on the i even with the name low enough for it to sit on the letter).
  // A mark that would hang off the letter, or over a hole in it, is still left off.
  function join(c, wpx, angle = 0, under = null, facePx = 0) {
    const w = c.width, h = c.height, g = c.getContext("2d"), A = g.getImageData(0, 0, w, h).data;
    const seen = new Uint8Array(w * h), comps = [], stack = [], on = q => A[q * 4] > 127;
    for (let s = 0; s < w * h; s++) {
      if (seen[s] || !on(s)) continue;
      const edge = [], all = []; seen[s] = 1; stack.push(s);
      while (stack.length) {
        const q = stack.pop(), x = q % w, y = (q - x) / w; all.push(q);
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1 || !on(q - 1) || !on(q + 1) || !on(q - w) || !on(q + w)) edge.push(q);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const r = ny * w + nx; if (!seen[r] && on(r)) { seen[r] = 1; stack.push(r); }
        }
      }
      if (all.length > 6) comps.push({ n: all.length, edge, all });
    }
    if (comps.length < 2) return 0;
    comps.sort((a, b) => b.n - a.n);
    const thinned = (list, most) => { const step = Math.max(1, Math.ceil(list.length / most)); return list.filter((_, i) => i % step === 0); };
    const closest = (edgeA, edgeB) => { let best = null;
      for (const a of edgeA) { const ax = a % w, ay = (a - ax) / w; for (const b of edgeB) { const bx = b % w, by = (b - bx) / w, d = (ax - bx) ** 2 + (ay - by) ** 2; if (!best || d < best.d) best = { d, ax, ay, bx, by }; } }
      return best; };
    // the marks: much smaller than the biggest piece, with the nearest other piece straight below them
    const rad = angle * Math.PI / 180, down = [Math.sin(rad), Math.cos(rad)];
    const others = comps.map((cp, k) => thinned(comps.filter((_, m) => m !== k).flatMap(o => o.edge), 3000));
    const marks = new Set();
    comps.forEach((cp, k) => {
      if (k === 0 || cp.n > comps[0].n * 0.06) return;
      const b = closest(thinned(cp.edge, 300), others[k]); if (!b) return;
      const len = Math.sqrt(b.d) || 1, ux = (b.bx - b.ax) / len, uy = (b.by - b.ay) / len;
      if (ux * down[0] + uy * down[1] > 0.7) marks.add(k);
    });
    // the marks that sit wholly on the face stay, as pieces of their own (no bar)
    const loose = new Set();
    if (marks.size && under) {
      const D = distances(under, true);
      for (const k of marks) if (comps[k].all.every(q => D[q] >= facePx)) loose.add(k);
      for (const k of loose) marks.delete(k);
    }
    if (marks.size) {
      const img = g.getImageData(0, 0, w, h);
      for (const k of marks) for (const q of comps[k].all) img.data[q * 4] = img.data[q * 4 + 1] = img.data[q * 4 + 2] = 0;
      g.putImageData(img, 0, 0);
    }
    const kept = comps.filter((_, k) => !marks.has(k) && !loose.has(k));
    if (kept.length < 2) return 0;
    let done = kept[0].edge.slice(); const rest = kept.slice(1).map(c => thinned(c.edge, 500)); let bars = 0;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = "#fff"; g.lineWidth = wpx; g.lineCap = "round";
    while (rest.length) {
      const from = thinned(done, 3000); let best = null;
      rest.forEach((edge, k) => { const b = closest(edge, from); if (b && (!best || b.d < best.d)) best = { ...b, k }; });
      const len = Math.sqrt(best.d) || 1, ux = (best.bx - best.ax) / len, uy = (best.by - best.ay) / len, in_ = wpx * 0.6;   // run a little way into both pieces
      g.beginPath(); g.moveTo(best.ax - ux * in_, best.ay - uy * in_); g.lineTo(best.bx + ux * in_, best.by + uy * in_); g.stroke(); bars++;
      done = done.concat(rest[best.k]); rest.splice(best.k, 1);
    }
    g.restore();
    return bars;
  }

  // a blank picture the same size as another (black, drawn in dots, not mm)
  const blank = src => { const c = document.createElement("canvas"); c.width = src.width; c.height = src.height; const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); return c; };
  // The spine through the middle of a name-shaped backing (so a space or an icon never leaves a loose piece) is kept
  // inside the backing's own reach: on each row between its leftmost and rightmost dot, and on each column between its
  // top and bottom dot. The name's measured width can start before a script capital's first stroke, or run past a
  // capital's last, and the spine's square end then stuck out of the outline as a spike (the user's FREYA, 2026-11-21).
  function spineInside(dst, src) {
    const w = dst.width, h = dst.height, g = dst.getContext("2d", { willReadFrequently: true });
    const img = g.getImageData(0, 0, w, h), d = img.data, s = src.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const r0 = new Int32Array(h).fill(w), r1 = new Int32Array(h).fill(-1), c0 = new Int32Array(w).fill(h), c1 = new Int32Array(w).fill(-1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4] > 127) { if (x < r0[y]) r0[y] = x; r1[y] = x; if (y < c0[x]) c0[x] = y; c1[x] = y; }
    for (let y = 0; y < h; y++) for (let x = r0[y]; x <= r1[y]; x++) {
      const i = (y * w + x) * 4; if (s[i] > d[i] && y >= c0[x] && y <= c1[x]) { d[i] = d[i + 1] = d[i + 2] = s[i]; d[i + 3] = 255; }
    }
    g.putImageData(img, 0, 0);
  }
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

  // A joined-up name, drawn as one word (the shared Engine.drawText draws letter by letter, which loses the font's
  // kerning and joining shapes, so even Pacifico's letters stood apart), centred on (cx, cy) by its capitals, with
  // spacing px added between letters (negative closes it up). Returns its width.
  function word(g, text, font, em, spacing, cx, cy, measureOnly) {
    const [weight, family] = String(font).includes("|") ? String(font).split("|") : ["", font];
    g.font = `${weight ? weight + " " : ""}${em}px "${family}"`;
    g.textBaseline = "alphabetic";
    if ("letterSpacing" in g) g.letterSpacing = spacing + "px";
    const width = g.measureText(text).width, capH = g.measureText("H").actualBoundingBoxAscent || em * 0.72;
    if (!measureOnly) g.fillText(text, cx - width / 2, cy + capH / 2);
    return width;
  }
  // how many sizeable pieces a picture is in (small marks, like the dot on an i, aren't counted)
  function bigPieces(c) {
    const w = c.width, h = c.height, A = c.getContext("2d").getImageData(0, 0, w, h).data, seen = new Uint8Array(w * h), sizes = [], st = [];
    for (let s0 = 0; s0 < w * h; s0++) {
      if (seen[s0] || A[s0 * 4] <= 127) continue;
      let n = 0; seen[s0] = 1; st.push(s0);
      while (st.length) {
        const q = st.pop(), x = q % w, y = (q - x) / w; n++;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          const r = ny * w + nx; if (!seen[r] && A[r * 4] > 127) { seen[r] = 1; st.push(r); }
        }
      }
      sizes.push(n);
    }
    const most = Math.max(0, ...sizes);
    return sizes.filter(n => n > most * 0.06).length;
  }

  // d: { L: the capital, lfont, x: the name, font (engine font strings, e.g. "400|Pacifico"), z: S | M | L,
  //      ns: name height as % of the capital's height, px / py: name's middle, % of the capital's width / height from
  //      its middle (right and up are +), a: tilt in degrees (anticlockwise +), plate: true = on a backing (see backing()) }
  // returns { back, front, plate (canvases; plate = the backing, or null), cell, cx, cy (the capital's middle in the
  //      picture), w, h (the capital, mm), on, warn }
  function layout(d, cell) {
    const H = SIZES[d.z] || SIZES.M, ch = bigText(d.L) || "A", warn = [], sp = bigSpacing(ch, d.lfont);
    // the capital (or number), sized so its ink is exactly H tall whatever the font
    const probe = ink(ch, d.lfont, 100, sp), tall = (probe.up + probe.down) || 72;
    const big = ink(ch, d.lfont, 100 * H / tall, sp), w = (big.l + big.r) || H * 0.6;
    // the name
    const text = String(d.x || "").trim(), cap = H * d.ns / 100, em = cap / 0.72, gap = 0, margin = Math.max(1.6, cap * 0.16);
    const whole = !!text && !d.plate;   // a joined-up script: drawn as one word, closed up if it needs it (see below)
    const tw = !text ? 0 : whole ? word(document.createElement("canvas").getContext("2d"), text, d.font, em, 0, 0, 0, true)
      : Engine.drawText(document.createElement("canvas").getContext("2d"), text, d.font, em, gap, 0, 0, true);
    // the second line: centred under the name, close enough that the backing's outline joins the two lines up
    const text2 = line2(d), font2 = d.font2 || d.font, cap2 = cap * (d.n2 || DEFAULTS.n2) / 100, em2 = cap2 / 0.72;
    const dy2 = text2 ? cap / 2 + cap * 0.3 + cap2 * 0.12 + cap2 / 2 : 0;   // its middle, below the name's (in the name's frame)
    const tw2 = text2 ? Engine.drawText(document.createElement("canvas").getContext("2d"), text2, font2, em2, 0, 0, 0, true) : 0;
    const nx = w * d.px / 100, ny = -H * d.py / 100;   // from the capital's middle
    const reach = text ? Math.hypot(Math.max(tw, tw2) / 2, Math.max(em * 0.85, dy2 + em2 * 0.7)) + margin : 0;
    // the charms' middles, sizes and reach (mm, from the capital's middle, y down as in the pictures)
    const charms = (Array.isArray(d.ch) ? d.ch : []).slice(0, MAX_CHARMS).map((c, i) => {
      const e = isCharm(c.e) ? c.e : null, S = H * c.s / 100, edge = Math.max(CHARM.minEdge, S * CHARM.edge);
      return e ? { i, c, e, S, edge, mx: w * c.x / 100, my: -H * c.y / 100, r: S * 0.75 + edge * 2.5 } : null;
    }).filter(Boolean);
    // the picture holds the capital, the name and the charms wherever they've been moved to
    const pad = 2, spots = [[nx, ny, reach], ...charms.map(c => [c.mx, c.my, c.r])];
    const x0 = Math.min(-w / 2, ...spots.map(([x, , r]) => x - r)) - pad, x1 = Math.max(w / 2, ...spots.map(([x, , r]) => x + r)) + pad;
    const y0 = Math.min(-H / 2, ...spots.map(([, y, r]) => y - r)) - pad, y1 = Math.max(H / 2, ...spots.map(([, y, r]) => y + r)) + pad;
    const W = x1 - x0, Hh = y1 - y0, cx = -x0, cy = -y0;
    const back = Tags.canvasMm(W, Hh, cell), front = Tags.canvasMm(W, Hh, cell);
    back.g.font = big.css; back.g.textBaseline = "alphabetic"; if ("letterSpacing" in back.g) back.g.letterSpacing = big.spacing + "px";
    back.g.fillText(ch, cx - w / 2 + big.l, cy - H / 2 + big.up);
    // stands on its own: the bottom cut flat, a little at a time until the flat is wide enough to stand on
    const rowOf = y => Math.round((cy - y) / cell);   // a height on the letter (mm, up from its middle) to a row of the pictures
    let flat = null;
    if (mountOf(d) === "f") {
      const pw = back.c.width, ph = back.c.height, A = back.c.getContext("2d").getImageData(0, 0, pw, ph).data;
      const spanAt = r => { let a = -1, b = -1; if (r < 0 || r >= ph) return 0; for (let x = 0; x < pw; x++) if (A[(r * pw + x) * 4] > 127) { if (a < 0) a = x; b = x; } return a < 0 ? 0 : (b - a) * cell; };
      const need = Math.min(w * 0.9, Math.max(FREE.minSpan, w * FREE.span));
      let cut = FREE.cut;
      while (cut <= H * FREE.most && spanAt(rowOf(-H / 2 + cut)) < need) cut += 0.5;
      if (cut > H * FREE.most) { cut = H * FREE.most; warn.push("The bottom of this letter is too narrow to stand steady on its own. The table stand suits it better."); }
      const g = back.c.getContext("2d"); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#000"; g.fillRect(0, rowOf(-H / 2 + cut), pw, ph); g.restore();
      flat = { cut, row: rowOf(-H / 2 + cut) };
    }
    let on = 1, plate = null;
    if (text) {
      const turned = draw => { front.g.save(); front.g.translate(cx + nx, cy + ny); front.g.rotate(-d.a * Math.PI / 180); draw(front.g); front.g.restore(); };
      if (whole) {
        // close the letters up a hundredth of a letter-height at a time (at most a tenth) until the name is one piece;
        // whatever is still apart after that gets a small bridge in join()
        for (let k = 0; k <= 10; k++) {
          const g = front.c.getContext("2d"); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#000"; g.fillRect(0, 0, front.c.width, front.c.height); g.restore();
          front.g.fillStyle = "#fff";
          turned(g => word(g, text, d.font, em, -k * em / 100, 0, 0));
          if (bigPieces(front.c) <= 1) break;
        }
        // no backing: it must be one piece by itself, bar a dot that sits wholly on the letter (its pocket's clearance and
        // a millimetre of wall round it; a pocket reaching into the bevel is fine, it's only shallower there)
        join(front.c, Math.max(1.4, cap * 0.1) / cell, d.a, back.c, (GAP + 1) / cell);
      } else turned(g => { Engine.drawText(g, text, d.font, em, gap, 0, 0); if (text2) Engine.drawText(g, text2, font2, em2, 0, 0, dy2); });
      // how much of the name sits on the capital, and whether any separate piece of it would float
      const list = pieces(front.c, back.c), all = list.reduce((s, p) => s + p.all, 0);
      on = all ? list.reduce((s, p) => s + p.over, 0) / all : 1;
      if (d.plate) {
        // the backing: the name grown outwards, with a spine along its middle so spaces never leave a gap (and one along
        // the second line, joined to the first by a short upright)
        const p = Tags.canvasMm(W, Hh, cell);
        Tags.grow(front.c, p.c, margin / cell);
        const sp = Tags.canvasMm(W, Hh, cell);
        sp.g.save(); sp.g.translate(cx + nx, cy + ny); sp.g.rotate(-d.a * Math.PI / 180); sp.g.fillRect(-tw / 2, -cap * 0.22, tw, cap * 0.44);
        if (text2) { const nw = Math.min(tw, tw2) * 0.3; sp.g.fillRect(-tw2 / 2, dy2 - cap2 * 0.22, tw2, cap2 * 0.44); sp.g.fillRect(-nw / 2, 0, nw, dy2); }
        sp.g.restore();
        spineInside(p.c, sp.c);
        plate = p.c;
      }
      if (on < 0.35) warn.push("Most of the name is hanging off the letter. Move it back on so it holds together.");
      if (cap < 9) warn.push("The name is very small at this size. Make it bigger, or pick a larger letter.");
      if (text2 && cap2 < 5) warn.push("The second line is very small at this size. Make it bigger, or pick a larger letter.");
    }
    // the charms: each icon drawn where it goes, and its edge (the icon grown outwards, more if that's what it takes to
    // make it one piece)
    const sits = plate || (text ? front.c : null);
    const out = charms.map(k => {
      const pic = Tags.canvasMm(W, Hh, cell);
      pic.g.save(); pic.g.translate(cx + k.mx, cy + k.my); pic.g.rotate(-k.c.a * Math.PI / 180); drawCharm(pic.g, k.e, -k.S / 2, -k.S / 2, k.S, k.c.t); pic.g.restore();
      let edge = grown(pic.c, k.edge / cell);
      for (let more = 1.5; bigPieces(edge) > 1 && more <= 2.5; more += 0.5) edge = grown(pic.c, k.edge * more / cell);
      const list = pieces(edge, back.c), all = list.reduce((s, p) => s + p.all, 0), share = all ? list.reduce((s, p) => s + p.over, 0) / all : 0;
      if (share < 0.5) warn.push(`Charm ${k.i + 1} is mostly off the letter. Move it back on so it has something to glue to.`);
      if (k.S < 10) warn.push(`Charm ${k.i + 1} is very small at this size. Make it bigger, or pick a larger letter.`);
      else if (CHARMS[k.e] && CHARMS[k.e].text && k.S < 18) warn.push(`The words on charm ${k.i + 1} are very small at this size. Make the charm bigger so they print clearly.`);
      return { i: k.i, e: k.c.e, k: k.c.k, b: k.c.b, pic: pic.c, plate: edge };
    });
    // nothing that glues on may overlap anything else that does (each sits in its own pocket, level with the others)
    const touching = (a, b) => { const A = a.getContext("2d").getImageData(0, 0, a.width, a.height).data, B = b.getContext("2d").getImageData(0, 0, b.width, b.height).data;
      let n = 0; for (let q = 0; q < A.length; q += 4) if (A[q] > 127 && B[q] > 127) n++; return n * cell * cell > 2; };
    out.forEach((c, j) => {
      if (sits && touching(c.plate, grown(sits, GAP / cell))) warn.push(`Charm ${c.i + 1} overlaps the name. Move one of them so they don't touch.`);
      for (const o of out.slice(j + 1)) if (touching(c.plate, grown(o.plate, GAP / cell))) warn.push(`Charms ${c.i + 1} and ${o.i + 1} overlap. Move one of them so they don't touch.`);
    });
    // on a letter that stands on its own, nothing may reach below its flat bottom
    if (flat) {
      const below = pic => { if (!pic) return false; const A = pic.getContext("2d").getImageData(0, 0, pic.width, pic.height).data; for (let q = flat.row * pic.width * 4; q < A.length; q += 4) if (A[q] > 127) return true; return false; };
      if (below(sits)) warn.push("The name reaches below the bottom of the letter, so it wouldn't stand flat. Move it up.");
      out.forEach(c => { if (below(c.plate)) warn.push(`Charm ${c.i + 1} reaches below the bottom of the letter, so it wouldn't stand flat. Move it up.`); });
    }
    // wide letters at the bigger sizes can outgrow the print bed (an M at 200 mm is about 285 mm wide)
    if (w > MAX_W) warn.unshift(`At ${H / 10} cm tall this letter is ${Math.round(w)} mm wide, too wide to print in one piece. Pick a smaller size.`);
    return { back: back.c, front: text ? front.c : null, plate, charms: out, flat, cell, cx, cy, w, h: H, on, warn };
  }
  // the letter's thickness: thicker when it has to stand on its own
  const depthOf = d => (SIZES[d.z] || SIZES.M) * (mountOf(d) === "f" ? FREE.depth : DEPTH);
  // everything that glues into the face (the name or its backing, and every charm's edge), as one picture
  const glued = L => [L.plate || L.front, ...L.charms.map(c => c.plate)].filter(Boolean).reduce((a, b) => a ? either(a, b) : b, null);

  // The capital as a closed part with a 45° bevel of c mm round its front edge: the letter's shape up to depth - c, then a
  // stack of thin steps, each the outline moved in by exactly as much as the bevel at that height (from a distance map,
  // so sharp corners and thin strokes can't fold over themselves). With 0.2 mm steps, one per printed layer, it prints
  // exactly as a smooth 45° bevel would; the preview uses a few bigger ones. One part made of stacked closed shells.
  // hole (optional, 2026-11-17): a picture of a pocket to cut hole-deep down from the face, right into the layers, so the
  // print file carries the real cut (the user asked for it in place of a negative part the slicer subtracts). The layers
  // are split where the pocket's floor falls, and every layer above it has the pocket taken out of its picture.
  // back (optional, 2026-11-18): cuts into the back, { heights: [z…] where its shape changes, at: z => picture to take out
  // at that height (or null) } (the keyhole slots).
  // adds (optional): { heights, at: z => picture to add at that height } (the cake topper's spikes, 2026-11-18)
  function chamferMesh(canvas, cell, toXY, depth, c, step, hole, holeDepth, back, adds) {
    const n = Math.max(1, Math.round(c / step)), h = c / n, floor = hole ? depth - holeDepth : null;
    const cuts = [0, depth - c];
    for (let i = 1; i <= n; i++) cuts.push(depth - c + i * h);
    const add = z => { if (z > 0 && z < depth && !cuts.some(q => Math.abs(q - z) < 1e-6)) cuts.push(z); };
    if (floor !== null) add(floor);
    if (back) back.heights.forEach(add);
    if (adds) adds.heights.forEach(add);
    cuts.sort((a, b) => a - b);
    let open = null;   // the letter's picture with the pocket taken out: black where the pocket is
    if (hole) { open = blank(canvas); const g = open.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, open.width, open.height); g.globalCompositeOperation = "difference"; g.drawImage(hole, 0, 0); }
    const D = distances(canvas, true), shells = [];
    for (let k = 0; k < cuts.length - 1; k++) {
      const z0 = cuts[k], z1 = cuts[k + 1], into = (z0 + z1) / 2 - (depth - c);   // how far into the bevel this layer is
      let pic = into > 0 ? shrink(canvas, into / cell, D) : canvas;
      if (open && z0 >= floor - 1e-6) pic = both(pic, open);
      const cut = back && back.at((z0 + z1) / 2);
      if (cut) pic = both(pic, inverse(cut));
      const more = adds && adds.at((z0 + z1) / 2);
      if (more) pic = either(pic, more);
      const m = Tags.flatMesh(pic, cell, toXY, z0, z1);
      if (m) shells.push(m);
      else if (k === 0) return null;
    }
    const verts = [], tris = [];
    for (const m of shells) { const at = verts.length / 3; for (const v of m.verts) verts.push(v); for (const t of m.tris) tris.push(t + at); }
    return { verts, tris };
  }

  // white where either picture is
  const either = (a, b) => { const c = blank(a), g = c.getContext("2d"); g.drawImage(a, 0, 0); g.globalCompositeOperation = "lighten"; g.drawImage(b, 0, 0); return c; };
  // a white-on-black picture turned inside out
  const inverse = src => { const c = blank(src), g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "difference"; g.drawImage(src, 0, 0); return c; };

  // ---- wall-hanging keyhole slots on the back (Initials Studio, 2026-11-18, on unless switched off per design) ----
  // A round entry for the screw head, then a narrower slot running up the wall, so the letter slides down onto the screw.
  // Behind the slot's lips is a channel as wide as the entry for the head. The letter prints face down, so the back is on
  // top: the channel narrows into the slot at 45 degrees, so the lips grow in a little each layer and need no supports.
  // Sizes in mm: head (entry and channel width), shank (slot width), lip (thickness at the back), room (head room in the
  // channel), slide (how far the slot runs up from the entry's centre), wall (material kept all round).
  const KEY = { head: 9, shank: 4.5, lip: 2, room: 3, slide: 10, wall: 3 };
  const KEY_DEPTH = KEY.lip + (KEY.head - KEY.shank) / 2 + KEY.room;   // 7.25 mm from the back
  // Where they go, as entry-hole centres in mm from the capital's middle (y up the wall): two at the same height, as far
  // apart as the letter allows, as high as they fit; one if the letter only has room for one (an I); none if no room.
  function keyholeSpots(back, cell, cx, cy, w, H) {
    const D = distances(back, true), pw = back.width, ph = back.height, R = (KEY.head / 2 + KEY.wall) / cell;
    const fits = (x, y) => {
      for (let t = -KEY.head / 2; t <= KEY.slide + 0.01; t += 1) {
        const px = Math.round((cx + x) / cell), py = Math.round((cy - y - t) / cell);
        if (px < 0 || py < 0 || px >= pw || py >= ph || D[py * pw + px] < R) return false;
      }
      return true;
    };
    let single = null;
    for (let y = H / 2 - KEY.slide - KEY.wall; y > -H / 2 + KEY.wall; y -= 1) {
      const xs = []; for (let x = -w / 2; x <= w / 2; x += 1) if (fits(x, y)) xs.push(x);
      if (!xs.length) continue;
      const a = xs[0], b = xs[xs.length - 1];
      if (b - a >= Math.max(25, w * 0.3)) return [{ x: a, y }, { x: b, y }];
      if (!single) single = { x: xs.reduce((m, x) => Math.abs(x) < Math.abs(m) ? x : m, xs[0]), y };   // the most central
    }
    return single ? [single] : [];
  }
  // what to take out at height z (from the back) for those spots: the slot and entry through the lip, then the channel
  // widening at 45 degrees to the head's width, then the full-width head room
  function keyholeCut(back, cell, cx, cy, spots) {
    const heights = [KEY.lip, KEY_DEPTH];
    for (let z = KEY.lip + STEP; z < KEY.lip + (KEY.head - KEY.shank) / 2 - 1e-6; z += STEP) heights.push(z);
    heights.push(KEY.lip + (KEY.head - KEY.shank) / 2);
    const at = z => {
      if (z >= KEY_DEPTH || !spots.length) return null;
      const r = z < KEY.lip ? KEY.shank / 2 : Math.min(KEY.head / 2, KEY.shank / 2 + (z - KEY.lip));
      const p = Tags.canvasMm(back.width * cell, back.height * cell, cell), g = p.g;
      g.strokeStyle = "#fff"; g.lineCap = "round";
      for (const { x, y } of spots) {
        g.lineWidth = 2 * r; g.beginPath(); g.moveTo(cx + x, cy - y); g.lineTo(cx + x, cy - y - KEY.slide); g.stroke();
        g.beginPath(); g.arc(cx + x, cy - y, KEY.head / 2, 0, Math.PI * 2); g.fill();
      }
      return p.c;
    };
    return { heights, at };
  }

  // ---- how it's used (2026-11-18, the user's sister's idea: cake and table toppers): d.m is "w" on the wall (the
  // default; keyhole slots are a separate choice), "s" on a table stand, or "c" a cake topper ----
  // The table stand: a base block the letter drops into from above, printed upright on its own. Its slot follows the
  // bottom of the letter: each column is cut from the top of the base down to the letter's lowest point in it, so even a
  // 0, 3 or 8 sits in it, nothing catches on the way in, and the slot's walls never overhang (no supports). Same 0.2 mm
  // fit as the name's pocket. Sizes: SEAT how deep the letter sits in (share of its height, at least 8 mm), UNDER the
  // floor under it, DEEP how far the base reaches front to back in all (share of the height), RIM the base past the slot.
  const STAND = { seat: 0.06, minSeat: 8, under: 5, deep: 0.4, rim: 10 };
  // The cake spikes: flat pointed stakes under the letter's lowest points (two, or one under a narrow letter), printed
  // with the letter, flat on the plate on its face side. SPIKE: width, thickness, and length as a share of the height.
  const SPIKE = { w: 8, t: 4, len: 0.3, into: 10 };
  // the letter's lowest point in each column of its picture, in rows (or -1), between rows r0 and r1
  function lowest(pic, r0, r1) {
    const w = pic.width, A = pic.getContext("2d").getImageData(0, 0, w, pic.height).data, out = new Int32Array(w).fill(-1);
    for (let x = 0; x < w; x++) for (let y = Math.min(r1, pic.height - 1); y >= Math.max(0, r0); y--) if (A[(y * w + x) * 4] > 127) { out[x] = y; break; }
    return out;
  }
  // the base, in the letter's own frame (x across, y up the letter, z through it from the back); Initials Studio stands
  // it on its bottom to print. Returns { mesh, bottom: the y of its underside }.
  function standMesh(L, cell, depth, H) {
    const seat = Math.max(STAND.minSeat, H * STAND.seat), yb = -H / 2, T = Math.max(12, (H * STAND.deep - depth) / 2);
    // a picture taller than the letter's, reaching below it for the base
    const P = Tags.canvasMm(L.back.width * cell, L.back.height * cell + STAND.under + 4, cell), toXY = (u, v) => [u - L.cx, v - (P.c.height * cell - L.cy)];
    const rowOf = y => Math.round((L.cy - y) / cell);   // a height on the letter (mm, up) to a row of the pictures
    const low = lowest(L.back, rowOf(yb + seat), rowOf(yb) + 2);
    const slot = Tags.canvasMm(P.c.width * cell, P.c.height * cell, cell), sg = slot.c.getContext("2d"), img = sg.getImageData(0, 0, slot.c.width, slot.c.height);
    let x0 = Infinity, x1 = -Infinity;
    low.forEach((r, x) => { if (r < 0) return; x0 = Math.min(x0, x); x1 = Math.max(x1, x); for (let y = rowOf(yb + seat) - 2; y <= r; y++) if (y >= 0) { const q = (y * slot.c.width + x) * 4; img.data[q] = img.data[q + 1] = img.data[q + 2] = 255; } });
    sg.putImageData(img, 0, 0);
    if (!isFinite(x0)) return null;
    const cut = grown(slot.c, GAP / cell);
    const block = Tags.canvasMm(P.c.width * cell, P.c.height * cell, cell);
    const bx0 = x0 * cell - STAND.rim, bx1 = x1 * cell + STAND.rim, by0 = L.cy - (yb + seat), by1 = L.cy - (yb - STAND.under);
    block.g.beginPath(); block.g.roundRect(bx0, by0, bx1 - bx0, by1 - by0, 3); block.g.fill();
    const open = both(block.c, inverse(cut));
    const shells = [Tags.flatMesh(block.c, cell, toXY, -T, -GAP), Tags.flatMesh(open, cell, toXY, -GAP, depth + GAP), Tags.flatMesh(block.c, cell, toXY, depth + GAP, depth + T)].filter(Boolean);
    const verts = [], tris = [];
    for (const m of shells) { const at = verts.length / 3; for (const v of m.verts) verts.push(v); for (const t of m.tris) tris.push(t + at); }
    return { mesh: { verts, tris }, bottom: yb - STAND.under, seat, depthAll: depth + 2 * T, width: bx1 - bx0 };
  }
  // where the spikes go (x in mm from the capital's middle) and a picture of them
  function spikes(L, cell, H) {
    const yb = -H / 2, rowOf = y => Math.round((L.cy - y) / cell), bottomRow = rowOf(yb);
    const low = lowest(L.back, rowOf(yb + 30), bottomRow + 2), xs = [];
    low.forEach((r, x) => { if (r >= bottomRow - Math.round(2 / cell)) xs.push(x * cell - L.cx); });
    if (!xs.length) return null;
    const inset = SPIKE.w / 2 + 2, a = xs[0] + inset, b = xs[xs.length - 1] - inset;
    const at = b - a >= 25 ? [a, b] : [(xs[0] + xs[xs.length - 1]) / 2];
    const P = Tags.canvasMm(L.back.width * cell, L.back.height * cell + H * SPIKE.len + 4, cell), g = P.g, len = H * SPIKE.len, hw = SPIKE.w / 2;
    for (const x of at) {
      const cx = L.cx + x, top = L.cy - (yb + SPIKE.into), tip = L.cy - (yb - len);
      g.beginPath(); g.moveTo(cx - hw, top); g.lineTo(cx + hw, top); g.lineTo(cx + hw, tip - SPIKE.w); g.lineTo(cx, tip); g.lineTo(cx - hw, tip - SPIKE.w); g.closePath(); g.fill();
    }
    return { pic: P.c, at, len };
  }

  // The bevel for the PREVIEW only: a smooth 45° slope instead of steps (on screen each step shaded light then dark, which
  // read as a bad gradient; 2026-11-17). The outline is traced at a few depths into the bevel, and each pair of neighbouring
  // traces is joined by a strip of triangles, so the shading flows. Not a closed part: the print uses chamferMesh.
  // ---- knit finish (2026-11-24, Betty's chunky knit from the textured wall letters) ----
  // Stitches up to KNIT.A mm on the flat face, made as 0.2 mm layers (how the printer lays them down anyway): layer s is
  // where the stitch is at least (s - 0.5) / n high. It stops at the bevel and at the name's pocket. A knit letter prints
  // FACE UP (the texture can't go on the bed), and the name piece and backing get KNIT.A taller so they still stand proud.
  // Not for cake toppers. Stitch size is in mm, the same on every size of letter.
  const KNIT = { sw: 8.0, sh: 6.8, ang: 27 * Math.PI / 180, A: 2.0 };
  const TEXTURES = { "": "Smooth", knit: "Knit" };
  const textureOf = d => d && d.t === "knit" && mountOf(d) !== "c" ? "knit" : "";
  // how high the knit is at (x, y) mm, 0 to 1: per stitch two tilted legs making a V that points down
  function knitAt(x, y) {
    const { sw, sh, ang } = KNIT, st = Math.sin(ang), ct = Math.cos(ang), c0 = Math.floor(x / sw), r0 = Math.floor(y / sh);
    let P = 0;
    for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) {
      const xc = (c0 + dc + 0.5) * sw, yc = (r0 + dr + 0.5) * sh;
      for (const side of [-1, 1]) {
        const dx = x - (xc + side * 0.235 * sw), dy = y - yc, tx = side * st;
        const along = dx * tx + dy * ct, across = dx * ct - dy * tx;
        const q = 1 - (along / (0.6 * sh)) ** 2 - (across / (0.255 * sw)) ** 2;
        if (q > P * P) P = Math.sqrt(q);
      }
    }
    return P;
  }
  // the knit as layer meshes on top of the face (face: the flat part inside the bevel; keepOut: white where no knit goes)
  function knitLayers(face, cell, toXY, depth, keepOut) {
    const n = Math.max(1, Math.round(KNIT.A / STEP)), w = face.width, h = face.height;
    const f = face.getContext("2d").getImageData(0, 0, w, h).data, k = keepOut ? keepOut.getContext("2d").getImageData(0, 0, w, h).data : null;
    const P = new Float32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const q = j * w + i;
      if (f[q * 4] < 128 || (k && k[q * 4] >= 128)) continue;
      const [x, y] = toXY((i + 0.5) * cell, (h - j - 0.5) * cell);
      P[q] = knitAt(x, y);
    }
    const out = [];
    for (let s = 1; s <= n; s++) {
      const t = (s - 0.5) / n, c = blank(face), g = c.getContext("2d"), img = g.getImageData(0, 0, w, h);
      for (let q = 0; q < w * h; q++) if (P[q] >= t) { img.data[q * 4] = img.data[q * 4 + 1] = img.data[q * 4 + 2] = 255; }
      g.putImageData(img, 0, 0);
      const m = Tags.flatMesh(c, cell, toXY, depth + (s - 1) * STEP, depth + s * STEP);
      if (m) out.push(m);
    }
    return out;
  }
  const merge = (base, more) => {
    if (!base) return base;
    const verts = [...base.verts], tris = [...base.tris];
    for (const m of more) { const at = verts.length / 3; for (const v of m.verts) verts.push(v); for (const t of m.tris) tris.push(t + at); }
    return { verts, tris };
  };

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
    const L = layout(d, cell), depth = depthOf(d);
    const toXY = c => (u, v) => [u - L.cx, v - (c.height * cell - L.cy)];
    let back = smoothBevel(L.back, cell, toXY(L.back), depth, H * CHAMFER, 8) || Tags.flatMesh(L.back, cell, toXY(L.back), 0, depth);
    const knit = textureOf(d) === "knit", lift = knit ? KNIT.A : 0;
    if (knit) {
      const sits = glued(L);
      back = merge(back, knitLayers(shrink(L.back, H * CHAMFER / cell), cell, toXY(L.back), depth, sits ? grown(sits, GAP / cell) : null));
    }
    // the charms: the edge from the pocket's floor up, and the icon standing on it
    const edgeTop = depth + lift + CHARM.plate;
    const charms = L.charms.map(c => ({ k: c.k, b: c.b, edge: Tags.flatMesh(c.plate, cell, toXY(c.plate), depth - POCKET, edgeTop), icon: Tags.flatMesh(c.pic, cell, toXY(c.pic), edgeTop, edgeTop + H * ONPLATE) }));
    // the glued piece starts at the pocket's floor, so where it hangs off the letter you see it go into the face
    const floor = depth - POCKET, plateTop = depth + lift + (L.plate ? PLATE : 0);
    const plate = L.plate ? Tags.flatMesh(L.plate, cell, toXY(L.plate), floor, plateTop) : null;
    const nameTop = plateTop + H * (L.plate ? ONPLATE : RAISE);
    const front = L.front ? Tags.flatMesh(L.front, cell, toXY(L.front), L.plate ? plateTop : floor, nameTop + (L.plate ? 0 : lift)) : null;
    // how it's used: the stand under it, or the spikes (flat on the face side, as printed)
    const use = mountOf(d), stand = use === "s" ? standMesh(L, cell, depth, H) : null, sp = use === "c" ? spikes(L, cell, H) : null;
    const spikeMesh = sp ? Tags.flatMesh(sp.pic, cell, toXY(sp.pic), depth - SPIKE.t, depth) : null;
    return { back, front, plate, charms, stand: stand && stand.mesh, spikes: spikeMesh, w: L.w, h: L.h, depth: depth + lift, on: L.on, warn: L.warn };
  }

  // What gets printed (Initials Studio, 2026-11-17), each lying on its back with the face people see on top:
  //  - letter: the bevelled capital with the hollow the name glues into cut into it (POCKET deep, GAP bigger all round
  //    than what sits in it). Initials Studio turns it face down for printing.
  //  - piece: the name as its own print. With a backing: the backing POCKET + PLATE thick and the letters on top of it in
  //    their own colour (one two-colour print). Without: the name alone, POCKET + its stand-off thick.
  // All centred on the capital's middle, so the piece sits right over its pocket. cell: mm per dot of the pictures.
  function printParts(d, cell) {
    const H = SIZES[d.z] || SIZES.M;
    cell = cell || H / 1000;
    const L = layout(d, cell), depth = depthOf(d);
    const toXY = c => (u, v) => [u - L.cx, v - (c.height * cell - L.cy)];
    // the pocket, GAP bigger all round than what sits in it (the name and every charm), cut POCKET deep into the letter itself
    const sits = glued(L), hole = sits ? grown(sits, GAP / cell) : null;
    // the keyhole slots on the back when the design asks for them (d.hang), only where the letter is thick enough to keep a floor
    const use = mountOf(d), spots = use !== "w" || !d.hang || depth - KEY_DEPTH - POCKET < 2.5 ? [] : keyholeSpots(L.back, cell, L.cx, L.cy, L.w, H);
    const backCut = spots.length ? keyholeCut(L.back, cell, L.cx, L.cy, spots) : null;
    // the cake spikes are drawn on a taller picture, so the letter's is grown to match before the layers are made
    const sp = use === "c" ? spikes(L, cell, H) : null;
    let pic = L.back;
    if (sp) { pic = blank(sp.pic); pic.getContext("2d").drawImage(L.back, 0, 0); }
    const holePic = hole && sp ? (() => { const c = blank(sp.pic); c.getContext("2d").drawImage(hole, 0, 0); return c; })() : hole;
    const cutPic = backCut && sp ? { heights: backCut.heights, at: z => { const k = backCut.at(z); if (!k) return null; const c = blank(sp.pic); c.getContext("2d").drawImage(k, 0, 0); return c; } } : backCut;
    const adds = sp ? { heights: [depth - SPIKE.t], at: z => z > depth - SPIKE.t ? sp.pic : null } : null;
    let letter = chamferMesh(pic, cell, toXY(pic), depth, H * CHAMFER, STEP, holePic, POCKET, cutPic, adds) || Tags.flatMesh(L.back, cell, toXY(L.back), 0, depth);
    const knit = textureOf(d) === "knit", lift = knit ? KNIT.A : 0;
    if (knit) letter = merge(letter, knitLayers(shrink(L.back, H * CHAMFER / cell), cell, toXY(L.back), depth, hole));
    const stand = use === "s" ? standMesh(L, cell, depth, H) : null;
    const pocket = null;   // (was a negative part for the slicer until 2026-11-17; the cut is now in the letter)
    const piece = [];
    if (L.plate) {
      const top = POCKET + PLATE + lift;
      piece.push({ part: "backing", colour: "bc", mesh: Tags.flatMesh(L.plate, cell, toXY(L.plate), 0, top) });
      piece.push({ part: "name", colour: "k", mesh: Tags.flatMesh(L.front, cell, toXY(L.front), top, top + H * ONPLATE) });
    } else if (L.front) piece.push({ part: "name", colour: "k", mesh: Tags.flatMesh(L.front, cell, toXY(L.front), 0, POCKET + H * RAISE + lift) });
    // each charm is its own print, lying on its back: the edge in colour b (POCKET + CHARM.plate thick), the icon on top in
    // colour k (one two-colour print, or one colour when they match). colour here is the filament's name itself.
    const top = POCKET + CHARM.plate + lift;
    const charms = L.charms.map(c => ({ i: c.i, e: c.e, parts: [
      { part: "edge", colour: c.b, mesh: Tags.flatMesh(c.plate, cell, toXY(c.plate), 0, top) },
      { part: "charm", colour: c.k, mesh: Tags.flatMesh(c.pic, cell, toXY(c.pic), top, top + H * ONPLATE) }].filter(p => p.mesh) })).filter(c => c.parts.length);
    const closed = [letter, pocket, stand && stand.mesh, ...piece.map(p => p.mesh), ...charms.flatMap(c => c.parts.map(p => p.mesh))].every(m => !m || !m.tris || Tags.isClosed(m.tris));
    return { letter, pocket, stand, spikes: sp ? sp.at.length : 0, piece: piece.filter(p => p.mesh), charms, flat: L.flat, depth: depth + lift, faceUp: knit, w: L.w, h: L.h, warn: L.warn, closed, keyholes: spots };
  }

  // how wide the capital comes out (mm) without drawing anything, and whether that's wider than prints in one piece
  // (the store's Add to cart refuses those, 2026-11-17)
  function widthOf(d) {
    const H = SIZES[d.z] || SIZES.M, ch = bigText(d.L) || "A", sp = bigSpacing(ch, d.lfont), probe = ink(ch, d.lfont, 100, sp), tall = (probe.up + probe.down) || 72;
    const big = ink(ch, d.lfont, 100 * H / tall, sp);
    return (big.l + big.r) || H * 0.6;
  }
  const tooWide = d => widthOf(d) > MAX_W;
  const MOUNTS = { w: "On the wall", s: "Table stand", f: "Stands on its own", c: "Cake topper" };
  const mountOf = d => MOUNTS[d.m] ? d.m : "w";

  // the outline of a mesh lying flat: [x0, y0, x1, y1] and its height
  const bounds = m => { const v = m.verts; let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < v.length; i += 3) { x0 = Math.min(x0, v[i]); x1 = Math.max(x1, v[i]); y0 = Math.min(y0, v[i + 1]); y1 = Math.max(y1, v[i + 1]); z0 = Math.min(z0, v[i + 2]); z1 = Math.max(z1, v[i + 2]); }
    return { x0, y0, z0, x1, y1, z1 }; };

  // ---- design codes: "RTI1-" + the design as compact JSON, squeezed and written in URL-safe letters ----
  // { n: order name, i: [ { L: capital, lf: its font key, lc: its colour, x: name, f: name font key, k: name colour,
  //   bc: backing colour (only when backing() says there is one), z: size, h: 1 = keyhole hanging slots on the back (the
  //   buyer's choice, off unless ticked; added 2026-11-18, so older codes read as no slots), m: "s" table stand | "c" cake
  //   topper (left out for the wall; added 2026-11-18) | "f" stands on its own (2026-12-04), ns, px, py, a (left out when
  //   they're the usual values), x2: second line, f2: its font key, n2: its size (2026-12-04; left out with no second
  //   line), ch: charms [ { e: the icon's character, k: its colour, b: its edge's colour, s, x, y, a } ] (2026-12-04,
  //   left out when there are none) } ] }
  // Glow (2026-12-27, the illuminated letter, glow.js): a design may carry g: { d: body depth mm, f: lit face thickness mm }.
  // A set with a Glow letter in it is written as RTI2-, so a page or Studio from before Glow says it's a newer code and never
  // makes it as an ordinary letter by mistake. Sets without one are still RTI1-, letter for letter as before.
  const PREFIX = "RTI1-", PREFIX_GLOW = "RTI2-";
  const GLOW = { depths: [24, 34], faces: [0.8, 1.2, 1.6], d: 34, f: 1.2 };
  const glowOf = g => g && typeof g === "object" ? { d: GLOW.depths.includes(+g.d) ? +g.d : GLOW.d, f: GLOW.faces.includes(+g.f) ? +g.f : GLOW.f } : null;
  const b64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const unb64 = s => { s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
  async function pipe(bytes, stream) { const w = stream.writable.getWriter(); w.write(bytes); w.close(); return new Uint8Array(await new Response(stream.readable).arrayBuffer()); }
  const clean = (it, fonts) => {
    const o = { L: bigText(it.L) || "A", lf: letterFont(fonts[it.lf]) ? it.lf : "alfa", lc: String(it.lc || ""), x: String(it.x || "").trim().slice(0, 30), f: fonts[it.f] ? it.f : "pacifico", k: String(it.k || ""),
      bc: String(it.bc || ""), z: SIZES[it.z] ? it.z : "M", m: MOUNTS[it.m] ? it.m : "w", hang: !!(it.hang ?? it.h) };
    if (o.m !== "w") o.hang = false;   // keyhole slots are only for the wall
    o.t = textureOf({ t: it.t, m: o.m });   // finish (2026-11-24): "" smooth or "knit"; older codes have none, so smooth
    for (const key of Object.keys(DEFAULTS)) o[key] = Math.round(clamp(it[key] ?? DEFAULTS[key], LIMITS[key], DEFAULTS[key]));
    // the second line and the charms (2026-12-04); older codes have neither
    o.x2 = String(it.x2 || "").trim().slice(0, 30);
    o.f2 = fonts[it.f2] ? it.f2 : LINE2_FONT;
    const known = e => !!charmOf(e) || typeof Emotes === "undefined" || !!Emotes.find(e);
    o.ch = (Array.isArray(it.ch) ? it.ch : []).filter(c => c && c.e && known(String(c.e))).slice(0, MAX_CHARMS).map(c => {
      const q = { e: String(c.e), k: String(c.k || ""), b: String(c.b || "") };
      for (const key of Object.keys(CHARM_DEFAULTS)) q[key] = Math.round(clamp(c[key] ?? CHARM_DEFAULTS[key], CHARM_LIMITS[key], CHARM_DEFAULTS[key]));
      if (CHARMS[q.e] && CHARMS[q.e].text) q.t = charmText(q.e, c.t);   // the birth set's words (2026-12-06)
      return q;
    });
    const g = glowOf(it.g);   // Glow: one size, stands on its own, smooth
    if (g) { o.g = g; o.z = "L"; o.m = "f"; o.t = ""; o.hang = false; }
    return o;
  };
  async function encode(design, fonts) {
    const slim = {}, name = String(design.n || "").trim().slice(0, 40);
    if (name) slim.n = name;
    slim.i = design.i.map(it => { const o = clean(it, fonts); for (const key of Object.keys(DEFAULTS)) if (o[key] === DEFAULTS[key]) delete o[key]; if (!backing(o)) delete o.bc; if (o.hang) o.h = 1; delete o.hang; if (!o.t) delete o.t; if (o.m === "w") delete o.m;
      if (!line2(o)) { delete o.x2; delete o.f2; delete o.n2; } else if (o.f2 === LINE2_FONT) delete o.f2;
      if (!o.ch.length) delete o.ch; else o.ch = o.ch.map(c => { for (const key of Object.keys(CHARM_DEFAULTS)) if (c[key] === CHARM_DEFAULTS[key]) delete c[key]; return c; });
      return o; });
    return (slim.i.some(o => o.g) ? PREFIX_GLOW : PREFIX) + b64(await pipe(new TextEncoder().encode(JSON.stringify(slim)), new CompressionStream("deflate-raw")));
  }
  async function decode(text, fonts) {
    const m = String(text || "").match(/RTI(\d+)-([A-Za-z0-9_-]+)/);
    if (!m) throw new Error("there's no initials code in that (it starts with RTI1-)");
    if (m[1] !== "1" && m[1] !== "2") throw new Error(`that's a newer kind of code (RTI${m[1]})`);
    let json;
    try { json = JSON.parse(new TextDecoder().decode(await pipe(unb64(m[2]), new DecompressionStream("deflate-raw")))); }
    catch { throw new Error("the code is incomplete or mistyped (copy the whole thing)"); }
    if (!json || !Array.isArray(json.i) || !json.i.length) throw new Error("the code has no letters in it");
    return { code: `RTI${m[1]}-` + m[2], n: String(json.n || "").slice(0, 40), i: json.i.map(it => clean(it, fonts)) };
  }

  // the picture tools, shared with glow.js
  const pics = { blank, distances, fromDistances, grown, shrink, both, either, inverse, pieces };
  return { pics, GLOW, glowOf, PREFIX_GLOW, KNIT, TEXTURES, textureOf, KEY, KEY_DEPTH, STAND, SPIKE, MOUNTS, mountOf, SIZES, DEPTH, CHAMFER, POCKET, GAP, PLATE, RAISE, ONPLATE, MAX_W, JOINED, backing, printParts,
    line2, LINE2_FONT, MAX_CHARMS, CHARMS, charmName, charmText, drawCharm, charmIcon, CHARM, CHARM_LIMITS, CHARM_DEFAULTS, FREE, depthOf, bounds, widthOf, tooWide, LIMITS, DEFAULTS, letterFont, firstChar, bigText, layout, parts, PREFIX, clean, encode, decode };
})();
