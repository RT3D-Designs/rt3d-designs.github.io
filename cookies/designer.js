// RT3D cookie cutter customer designer (2026-12-04, prototype). Buyers pick what they're making (a name, a shape with
// words, a letter or number, or an animal), design it, choose the stamp, size and colours, see the cutter and stamp in 3D
// and the finished cookie, and get a design code (RTK1-, cookies.js). Same steps, dropdowns, 3D view and fonts as the
// magnet designer. Usually bought as sets, so the order holds many cutters.
"use strict";

const $ = s => document.querySelector(s);
const el = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v; else if (k === "style") e.style.cssText = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat()) if (c !== null && c !== undefined && c !== false) e.append(c.nodeType ? c : String(c));
  return e;
};
const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const F = DesignCode.FONTS, K = Cookies;
const MAX_ITEMS = 30;
const SIZE_NAMES = { T: "Topper", S: "Small", M: "Medium", L: "Large", CU: "Coffee", C6: "6\" cake", C8: "8\" cake", C10: "10\" cake" };
const COOKIE_SIZES = ["T", "S", "M", "L"];
const sizesFor = t => t.k === "stencil" ? K.STENCIL_SIZES : t.k === "name" ? K.nameSizes(engineItem(t)) : COOKIE_SIZES;   // long names: no size that would only cost more
const sizeOk = t => sizesFor(t).includes(t.z) ? t.z : sizesFor(t).includes("M") ? "M" : sizesFor(t).pop();
const isCake = z => z === "C6" || z === "C8" || z === "C10";
// stencil words: "Pattern" etc.
const STENCIL_MODES = [["words", "Words", "a name or message"], ["logo", "Your logo", window.RT3D_SAMPLER ? "upload yours" : "+$9"], ["animal", "An animal", "koala, roo, emu"], ["pattern", "Pattern", "snowflakes, hearts, stars"]];
// ready-made stamp messages: [label, first line, second line, first font, second font]
const MESSAGES = [
  ["Happy Birthday", "Happy Birthday", "Mia", "pacifico", "poppins"],
  ["Merry Christmas", "Merry Christmas", "The Smiths", "pacifico", "poppins"],
  ["Thank you", "Thank you", "", "pacifico", "poppins"],
  ["Congrats", "Congrats!", "", "lobster", "poppins"],
  ["It's a boy", "It's a boy!", "", "pacifico", "poppins"],
  ["It's a girl", "It's a girl!", "", "pacifico", "poppins"],
  ["Oh baby", "Oh baby", "", "pacifico", "poppins"],
  ["Best teacher", "Best Teacher", "Mrs Smith", "lobster", "poppins"],
  ["Mr & Mrs", "Mr & Mrs", "12.04.2027", "script", "poppins"],
  ["Initials", "A & J", "Est. 2027", "script", "poppins"],
  ["Happy Easter", "Happy Easter", "", "pacifico", "poppins"],
  ["Love you Mum", "Love you Mum", "", "pacifico", "poppins"],
  ["Dog's name", "Max", "", "luckiest", "poppins"],
];
const money = n => "$" + n.toFixed(2);
// coming soon on the websites (2026-12-06, the user: "push the cookie cutters as coming soon to the websites"): the store's
// sampler page and the GitHub site set RT3D_SAMPLER, and no prices show until they go on sale
const SAMPLER = !!window.RT3D_SAMPLER;
const sizeText = (t, z) => t.k === "stencil" ? (z === "CU" ? "9 cm, for a coffee cup" : isCake(z) ? `${K.SIZES[z] / 10} cm across` : z === "T" ? "5 cm, cupcake size" : `${K.SIZES[z] / 10} cm cookie`)
  : z === "T" && t.k !== "name" ? `${K.SIZES.T / 10} cm, cupcake size` : t.k === "name" ? `letters ${(K.nameCap(engineItem(t), z) / 10).toFixed(1)} cm` : t.k === "char" ? `${K.SIZES[z] / 10} cm tall` : `${K.SIZES[z] / 10} cm at its longest`;

let data = null, view = null, steps = null, colourFor = "c", show = "3d", last = null;
const state = { items: [], cur: 0 };
const cur = () => state.items[state.cur];
const colourOf = name => data.colours.find(c => c[0] === name) || data.colours[0];
const pick = (...names) => names.find(n => data.colours.some(c => c[0] === n)) || data.colours[0][0];

function newItem(from) {
  if (from) return JSON.parse(JSON.stringify(from));
  return { k: "shape", s: "fluted", a: "Koala", ch: "A", cf: "luckiest", z: "M", st: "words", b: 1, p: 0, lg: null, lo: 0, li: 0, lt: 140, lk: 1, sm: "words", pi: "Snowflake", pd: 1, c: pick("Red"), d: pick("Red"),
    l: [{ x: "The Smiths", f: "pacifico" }, { x: "Home baked", f: "poppins" }] };
}
const fontOf = key => `${(F[key] || F.poppins).weight}|${(F[key] || F.poppins).web}`;
const engineItem = t => ({ ...t, font: fontOf(t.cf), l: t.l.map(l => ({ x: l.x, font: fontOf(l.f) })), logo: usesLogo(t) ? inkOf(t) : null });
const usesLogo = t => t.k === "logo" || (t.k === "stencil" && t.sm === "logo");
const stampLines = t => t.k === "shape" ? 2 : t.k === "name" ? 0 : 1;
const usedLines = t => t.k === "stencil" ? (t.sm === "words" ? t.l.slice(0, 2) : []) : t.k === "name" ? [t.l[0]] : t.st === "words" ? t.l.slice(0, stampLines(t)) : [];
const words = t => usedLines(t).map(l => l.x.trim()).filter(Boolean);
const thing = t => t.k === "stencil" ? `${SIZE_NAMES[t.z]} stencil` : t.k === "logo" ? "Logo" : t.k === "name" ? "Name cutter" : t.k === "char" ? `Letter ${t.ch || "?"}` : t.k === "animal" ? t.a : K.SHAPES[t.s].label;
const label = (t, i) => t.k === "stencil" ? `Stencil · ${t.sm === "pattern" ? t.pi : t.sm === "animal" ? t.a : t.sm === "logo" ? "logo" : words(t)[0] || "words"}` : t.k === "name" ? (t.l[0].x.trim() || `Cutter ${i + 1}`) : t.k === "char" ? `${t.ch || "?"}${words(t).length ? " · " + words(t)[0] : ""}` : `${thing(t)}${words(t).length ? " · " + words(t)[0] : ""}`;
const stampText = t => t.k === "stencil" ? (t.sm === "pattern" ? `${t.pi} pattern` : t.sm === "animal" ? t.a : t.sm === "logo" ? "logo" : words(t).length ? words(t).join(" / ") : "no words yet") : t.k === "logo" ? "logo stamp" + (words(t).length ? ": " + words(t)[0] : "") : !K.hasStamp(t) ? "no stamp" : t.k === "animal" && t.st === "details" ? "details stamp" : t.k === "name" ? "name stamp" : words(t).length ? "stamp: " + words(t).join(" / ") : "plain stamp";
const describe = t => t.k === "stencil" ? `Stencil, ${K.SHAPES[t.s].label.toLowerCase()} · ${stampText(t)}${t.sm === "logo" ? ` (${t.lg ? t.lg.n : "sample logo"})` : ""} · ${SIZE_NAMES[t.z]}, ${sizeText(t, t.z)} · ${t.c}${SAMPLER ? "" : ` · ${money(K.itemPrice(t))}`}` : `${t.k === "logo" ? `Logo stamp + cutter (${t.lg ? t.lg.n : "sample logo"}), ${t.lo ? "logo-shaped" : K.SHAPES[t.s].label.toLowerCase()}` : thing(t)} · ${stampText(t)} · ${SIZE_NAMES[t.z]}, ${sizeText(t, t.z)}${t.p && t.k !== "name" ? " · on a stick" : ""} · ${t.c} cutter${K.hasStamp(t) ? `, ${t.d} stamp` : ""}${SAMPLER ? "" : ` · ${money(K.itemPrice(t))}`}`;

// ---- logos: the picture the buyer uploads stays on their device (and comes to us with the code); the code only names it ----
const LOGO_MAX = 600;
const logoSrc = new Map(), inks = new Map();
const hashOf = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, "0"); };
function sampleLogo() {
  if (!logoSrc.has("sample")) {
    const c = document.createElement("canvas"); c.width = c.height = 400;
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 400, 400); g.fillStyle = "#222";
    const e = K.emote("Cupcake"); if (e) Emotes.draw(g, e, 40, 30, 320);
    logoSrc.set("sample", c);
  }
  return logoSrc.get("sample");
}
const loadImage = async url => { const img = new Image(); img.src = url; await img.decode(); return img; };
function imgToCanvas(img) {
  const w0 = img.naturalWidth || LOGO_MAX, h0 = img.naturalHeight || LOGO_MAX, k = Math.min(1, LOGO_MAX / Math.max(w0, h0));
  const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); return c;
}
const lum = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
// light logo on a dark background, or a light logo on a clear one?
function guessInvert(c) {
  const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data;
  let clear = 0, n = 0, sum = 0, edge = 0, en = 0;
  for (let i = 0; i < d.length; i += 4) { n++; if (d[i + 3] < 128) clear++; else sum += lum(d, i); }
  for (let x = 0; x < c.width; x++) for (const y of [0, c.height - 1]) { const i = (y * c.width + x) * 4; if (d[i + 3] >= 128) { edge += lum(d, i); en++; } }
  if (clear > n * 0.1) return sum / Math.max(1, n - clear) > 165 ? 1 : 0;     // clear background: what colour is the logo?
  return en && edge / en < 110 ? 1 : 0;                                       // solid background: is it dark?
}
async function readLogo(file) {
  const url = URL.createObjectURL(file);
  try {
    const c = imgToCanvas(await loadImage(url)), data = c.toDataURL("image/png"), h = hashOf(data);
    logoSrc.set(h, c);
    try { localStorage.setItem("rt3d-cookie-logo-" + h, data); } catch { toast("Logo too big to keep on this device: it'll be gone if you reload"); }
    return { ref: { n: file.name.slice(0, 60), h }, inv: guessInvert(c) };
  } finally { URL.revokeObjectURL(url); }
}
async function ensureLogo(t) {
  if (!usesLogo(t) || !t.lg || logoSrc.has(t.lg.h)) return;
  const d = localStorage.getItem("rt3d-cookie-logo-" + t.lg.h);
  if (d) { try { logoSrc.set(t.lg.h, imgToCanvas(await loadImage(d))); } catch { } }
}
// the part of the picture that gets pressed in: white on clear, cropped tight, or null if nothing's found
function inkOf(t) {
  const h = t.lg && logoSrc.has(t.lg.h) ? t.lg.h : "sample", src = h === "sample" ? sampleLogo() : logoSrc.get(h);
  const key = `${h}|${t.li ? 1 : 0}|${t.lt}`;
  if (inks.has(key)) return inks.get(key);
  const W = src.width, H = src.height, d = src.getContext("2d").getImageData(0, 0, W, H).data, thr = t.lt || 140, ink = new Uint8Array(W * H);
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, on = d[i + 3] >= 128 && (t.li ? lum(d, i) > thr : lum(d, i) < thr);
    if (on) { ink[y * W + x] = 1; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  let out = null;
  if (x1 >= 0) {
    const w = x1 - x0 + 1, hh = y1 - y0 + 1, c = document.createElement("canvas"); c.width = w; c.height = hh;
    const g = c.getContext("2d"), img = g.createImageData(w, hh);
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) { const j = (y * w + x) * 4; img.data[j] = img.data[j + 1] = img.data[j + 2] = 255; img.data[j + 3] = ink[(y + y0) * W + x + x0] ? 255 : 0; }
    g.putImageData(img, 0, 0);
    // a small dark-on-light picture of it, for the thumbnail
    const th = document.createElement("canvas"), k = Math.min(1, 160 / Math.max(w, hh)); th.width = Math.max(1, Math.round(w * k)); th.height = Math.max(1, Math.round(hh * k));
    const tg = th.getContext("2d"); tg.drawImage(c, 0, 0, th.width, th.height); tg.globalCompositeOperation = "source-in"; tg.fillStyle = "#1d2733"; tg.fillRect(0, 0, th.width, th.height);
    out = { canvas: c, w, h: hh, thumb: th.toDataURL() };
  }
  inks.set(key, out); return out;
}

// ---- drawing the controls ----
function render() {
  const t = cur();
  const remove = i => { state.items.splice(i, 1); state.cur = Math.min(state.cur, state.items.length - 1); changed(); };
  $("#tabs").replaceChildren(...[...state.items.map((x, i) => el("button", { type: "button", class: "tab" + (i === state.cur ? " on" : ""), onclick: () => { state.cur = i; changed(); } },
    el("i", { style: `background:${colourOf(x.c)[1]}` }), label(x, i),
    state.items.length > 1 ? el("span", { class: "x", role: "button", tabindex: "0", "aria-label": "Remove this cutter", onclick: e => { e.stopPropagation(); remove(i); } }, "×") : null)),
    state.items.length < MAX_ITEMS ? el("button", { type: "button", class: "tab add", onclick: addItem }, "+ Add cutter") : null].filter(Boolean));
  $("#orderList").replaceChildren(...state.items.map((x, i) => el("button", { type: "button", class: "order-row" + (i === state.cur ? " on" : ""), onclick: () => { state.cur = i; changed(); steps.open("stepDesign"); } },
    el("i", { style: `background:${colourOf(x.c)[1]}` }),
    el("span", {}, el("b", {}, `${i + 1}. ${label(x, i)}`), el("small", {}, describe(x))),
    el("span", { class: "edit" }, i === state.cur ? "Editing" : "Edit"))));
  $("#addItem2").hidden = state.items.length >= MAX_ITEMS;

  // 1: what
  $("#kinds").replaceChildren(...Object.entries(K.KINDS).filter(([k]) => SAMPLER || k !== "logo").map(([k, v]) => el("button", { type: "button", class: t.k === k ? "on" : "", "aria-pressed": t.k === k ? "true" : "false", onclick: () => { setKind(t, k); changed(); } }, kindTile(k), v)));
  $("#kindHint").textContent = K.KIND_HINTS[t.k];

  // 2: the design itself
  const box = $("#design");
  if (t.k === "name") {
    $("#designTitle").textContent = "The name";
    box.replaceChildren(lineCard(t.l[0], { max: 14, placeholder: "Type a name", aria: "The name", fontLabel: "Name font", sample: "Name" }));
    $("#designHint").textContent = "Short names make the best cookies. Chunky or joined-up script fonts hold together best.";
  } else if (t.k === "char") {
    $("#designTitle").textContent = "The letter or number";
    const input = el("input", { type: "text", value: t.ch, maxlength: 2, placeholder: "A", autocomplete: "off", "aria-label": "The letter or number", class: "char-input",
      oninput: e => { t.ch = e.target.value.replace(/\s/g, "").slice(0, 2); changed(true); fonts.refresh(); } });
    const fonts = Picker.fonts({ groups: chunky(), value: t.cf, sample: () => t.ch || "A", onPick: k => { t.cf = k; changed(); }, label: "Font" });
    box.replaceChildren(el("div", { class: "line" }, input, el("div", { class: "pick-pair" }, fonts.root)));
    $("#designHint").textContent = "One letter or number (or two, like 21). The middles of letters like B and O are cut out too, unless you add a stamp. Making an alphabet or a whole name? Add each letter to your order: 4 or more are 10% off.";
  } else if (t.k === "logo") {
    $("#designTitle").textContent = "Your logo";
    box.replaceChildren(...logoControls(t),
      el("div", { class: "label" }, "Cookie shape"),
      el("div", { class: "shape-tiles orn-tiles small-tiles" },
        el("button", { type: "button", class: t.lo ? "on" : "", onclick: () => { t.lo = 1; changed(); } }, logoTile(t), "Follow my logo"),
        ...Object.entries(K.SHAPES).filter(([, s]) => s.group === "Classic").map(([k, s]) => el("button", { type: "button", class: !t.lo && t.s === k ? "on" : "", onclick: () => { t.lo = 0; t.s = k; changed(); } }, shapeTile(k), s.label))));
    $("#designHint").textContent = "PNG, JPG or SVG with a plain background. Bold, simple logos press in best. We'll send you a proof in the chat before we print.";
  } else if (t.k === "stencil") {
    $("#designTitle").textContent = "The stencil's shape";
    box.replaceChildren(el("div", { class: "shape-tiles orn-tiles small-tiles" }, ...Object.entries(K.SHAPES).filter(([, s]) => s.group === "Classic").map(([k, s]) =>
      el("button", { type: "button", class: t.s === k ? "on" : "", onclick: () => { t.s = k; changed(); } }, shapeTile(k), s.label))));
    $("#designHint").textContent = "The hole in the middle, where the icing sugar goes. A circle suits round cookies, cakes and coffee cups. A wide frame round it keeps the sugar off the rest.";
  } else if (t.k === "animal") {
    $("#designTitle").textContent = "The animal";
    box.replaceChildren(...animalPicker(t));
    $("#designHint").textContent = "Our own Aussie animals for Australia Day and school projects; farm and zoo animals for kids' parties. Pick Animal details to press in their eyes and noses.";
  } else {
    $("#designTitle").textContent = "The shape";
    const groups = [...new Set(Object.values(K.SHAPES).map(s => s.group))];
    box.replaceChildren(...groups.map(gname => el("div", {}, el("div", { class: "label" }, gname),
      el("div", { class: "shape-tiles orn-tiles small-tiles" }, ...Object.entries(K.SHAPES).filter(([, s]) => s.group === gname && (!s.emote || K.emote(s.emote))).map(([k, s]) =>
        el("button", { type: "button", class: t.s === k ? "on" : "", onclick: () => { t.s = k; changed(); } }, shapeTile(k), s.label))))));
    $("#designHint").textContent = "The fluted circle and the plaque are the classics for names and messages.";
  }

  // 3: the stamp (or what's cut through the stencil)
  const sten = t.k === "stencil";
  $("#stampTitle").textContent = sten ? "What's cut out" : "The stamp";
  $("#stampIntro").textContent = sten ? "Lay the stencil on, dust icing sugar or cocoa through it (or airbrush, or spread royal icing), and lift it off. The middles of letters like O and A are held by thin bridges, like a stencil font."
    : "The stamp drops inside the cutter after you cut, and presses your words into the cookie. It's made back to front, so the cookie reads the right way round.";
  $("#nextStamp").textContent = sten ? "Next: what's cut out" : "Next: the stamp";
  $("#showCookie").textContent = sten ? (isCake(t.z) ? "Your cake" : t.z === "CU" ? "Your coffee" : "Your cookie") : "Your cookie";
  $("#view").setAttribute("aria-label", sten ? "Your stencil, drag to turn" : "Your cutter and stamp, drag to turn");
  $("#viewSwitch").children[0].textContent = sten ? "Stencil" : "Cutter and stamp";
  if (sten) renderStencilBits(t);
  else {
  const modes = t.k === "logo" ? ["words"] : t.k === "animal" ? (K.PLAIN.includes(t.a) ? ["words", "none"] : ["words", "details", "none"]) : ["words", "none"];
  $("#stampMode").replaceChildren(...modes.map(m => el("button", { type: "button", class: t.st === m ? "on" : "", onclick: () => { t.st = m; changed(); } },
    m === "words" ? (t.k === "name" ? "Name pressed in" : t.k === "logo" ? "Logo stamp" : "Words") : K.STAMPS[m],
    el("small", {}, m === "none" ? "just the cutter" : m === "details" ? "eyes, ears, wings" : t.k === "logo" ? "included" : (SAMPLER ? "a stamp too" : `+${money(K.PRICES.stamp[t.z])}`)))));
  $("#msgBox").hidden = !(t.k === "shape" && t.st === "words");
  if (!$("#msgBox").hidden) $("#messages").replaceChildren(...MESSAGES.map(([lab, a, b, fa, fb]) => el("button", { type: "button", class: "chip" + (t.l[0].x === a ? " on" : ""),
    onclick: () => { t.l[0] = { x: a, f: fa }; t.l[1] = { x: b, f: fb }; changed(); toast(b ? "Message added: change the name to yours" : "Message added"); } }, lab)));
  const n = t.st === "words" ? stampLines(t) : 0;
  $("#stampLines").replaceChildren(...t.l.slice(0, n).map((l, i) => lineCard(l, {
    max: K.MAX_CHARS[i], placeholder: t.k === "shape" ? (i ? "Second line (optional), e.g. Home baked" : "e.g. The Smiths") : t.k === "logo" ? "Optional, e.g. Rosie's Bakery" : "A name (optional), e.g. Mia",
    aria: i ? "Second line" : "Stamp words", fontLabel: i ? "Second line font" : "Font", sample: i ? "2026" : "Smiths", head: t.k === "shape" ? (i ? "Second line" : "First line") : t.k === "logo" ? "Words under the logo" : "Name on the stamp" })));
  $("#ringBox").hidden = !((t.k === "shape" || t.k === "logo") && t.st === "words");
  $("#thickBox").hidden = t.k !== "logo";
  document.querySelectorAll("#thick button").forEach(x => x.classList.toggle("on", +x.dataset.v === (t.lk ? 1 : 0)));
  document.querySelectorAll("#ring button").forEach(x => x.classList.toggle("on", +x.dataset.v === (t.b ? 1 : 0)));
  }

  // 4, 5
  const zs = sizesFor(t);
  $("#size").className = "seg " + (zs.length > 4 ? "size8" : "size4");
  $("#size").replaceChildren(...zs.map(z => el("button", { type: "button", class: t.z === z ? "on" : "", onclick: () => { t.z = z; changed(); } }, SIZE_NAMES[z], el("small", {}, sizeText(t, z)))));
  $("#sizeHint").textContent = sten ? (t.z === "CU" ? "Coffee size fits a standard cup: dust cocoa or cinnamon over the froth." : isCake(t.z) ? "Cake stencils sit on top of the cake, frame and all, with the pattern inside." : "Cookie stencils are 0.6 mm thin with a stiff rim, so they lie flat and lift off cleanly.")
    : t.z === "T" ? "Topper size is for cupcakes: stamp fondant discs, or cut mini cookies. Add a list of names to make a set."
    : "Cutters are 14 mm deep: thick enough for gingerbread and shortbread. Great for fondant and play-dough too.";
  $("#popBox").hidden = t.k === "name" || sten;
  document.querySelectorAll("#pop button").forEach(x => x.classList.toggle("on", +x.dataset.v === (t.p ? 1 : 0)));
  const stamp = K.hasStamp(t);
  if (!stamp && colourFor === "d") colourFor = "c";
  $("#colourFor").children[1].hidden = !stamp;
  $("#colourFor").children[0].lastChild.previousSibling.textContent = sten ? "Stencil" : "Cutter";
  $("#c1Name").textContent = t.c; $("#c2Name").textContent = t.d;
  $("#c1Dot").style.background = colourOf(t.c)[1]; $("#c2Dot").style.background = colourOf(t.d)[1];
  document.querySelectorAll("#colourFor button").forEach(x => x.classList.toggle("on", x.dataset.v === colourFor));
  $("#colours").replaceChildren(...data.colours.map(([nm, hex, tr]) => el("button", { type: "button", class: (tr ? "trans " : "") + (nm === t[colourFor] ? "on" : ""), title: nm, "aria-label": nm, style: `background-color:${hex}`,
    onclick: () => { const same = t.c === t.d; t[colourFor] = nm; if (colourFor === "c" && same) t.d = nm; changed(); } })));
  refreshLabels();
}
// the animal choices, Aussie ones first: used by animal cutters and animal stencils
function animalPicker(t) {
  const animals = K.ANIMALS.filter(a => K.emote(a)), aussie = animals.filter(a => K.emote(a).group === "Aussie animals");
  const tilesOf = list => el("div", { class: "shape-tiles orn-tiles small-tiles" }, ...list.map(a => el("button", { type: "button", class: t.a === a ? "on" : "", onclick: () => { t.a = a; if (t.k === "animal" && t.st === "details" && K.PLAIN.includes(a)) { t.st = "none"; toast(`${a}: no details to press in, so there's no stamp. Pick Words to add a name`); } changed(); } }, animalTile(a), a)));
  return [el("div", { class: "label" }, "Aussie animals"), tilesOf(aussie), el("div", { class: "label" }, "More animals"), tilesOf(animals.filter(a => !aussie.includes(a)))];
}
const PATTERNS = ["Koala", "Kangaroo", "Snowflake", "Heart", "Star", "Flower", "Paw", "Leaf", "Butterfly", "Clover", "Pumpkin", "Bat", "Gift", "Crown", "Moon", "Bone"];
function renderStencilBits(t) {
  $("#stampMode").replaceChildren(...STENCIL_MODES.filter(([m]) => SAMPLER || m !== "logo").map(([m, a, b]) => el("button", { type: "button", class: t.sm === m ? "on" : "", onclick: () => { t.sm = m; changed(); } }, a, el("small", {}, b))));
  $("#msgBox").hidden = t.sm !== "words";
  if (t.sm === "words") $("#messages").replaceChildren(...MESSAGES.map(([lab, a, b, fa, fb]) => el("button", { type: "button", class: "chip" + (t.l[0].x === a ? " on" : ""),
    onclick: () => { t.l[0] = { x: a, f: fa }; t.l[1] = { x: b, f: fb }; changed(); toast(b ? "Message added: change the name to yours" : "Message added"); } }, lab)));
  const box = $("#stampLines");
  if (t.sm === "words") box.replaceChildren(...t.l.map((l, i) => lineCard(l, { max: K.MAX_CHARS[i], placeholder: i ? "Second line (optional)" : "e.g. Happy Birthday", aria: i ? "Second line" : "Stencil words",
    fontLabel: i ? "Second line font" : "Font", sample: i ? "Mia" : "Happy", head: i ? "Second line" : "First line" })));
  else if (t.sm === "logo") box.replaceChildren(el("div", { class: "line" }, ...logoControls(t)));
  else if (t.sm === "animal") box.replaceChildren(el("div", { class: "line" }, el("div", { class: "line-head" }, "The animal"), ...animalPicker(t)));
  else {
    const icons = Picker.icons({ onPick: e => { t.pi = e.name; changed(); toast(e.name + " pattern"); } });
    const now = icons.root.querySelector(".pick-now"); if (now) now.textContent = "More patterns";
    box.replaceChildren(el("div", { class: "line" },
      el("div", { class: "line-head" }, "The pattern"),
      el("div", { class: "shape-tiles orn-tiles small-tiles" }, ...[...new Set([t.pi, ...PATTERNS])].filter(n => K.emote(n)).map(n =>
        el("button", { type: "button", class: t.pi === n ? "on" : "", onclick: () => { t.pi = n; changed(); } }, patternTile(n), n))),
      el("div", { class: "pick-pair" }, icons.root),
      el("div", { class: "label" }, "How many"),
      el("div", { class: "seg" }, ...[[0, "A few", "big ones"], [1, "Some", "medium"], [2, "Lots", "small ones"]].map(([v, a, b]) =>
        el("button", { type: "button", class: (t.pd | 0) === v ? "on" : "", onclick: () => { t.pd = v; changed(); } }, a, el("small", {}, b))))));
  }
  $("#ringBox").hidden = true; $("#thickBox").hidden = true;
}
// upload, dark or light, and detail: for logo stamps and logo stencils
function logoControls(t) {
  const ink = inkOf(t);
  const file = el("input", { type: "file", accept: "image/png,image/jpeg,image/webp,image/svg+xml", hidden: true, onchange: async e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    try { const r = await readLogo(f); t.lg = r.ref; t.li = r.inv; t.lt = 140; changed(); toast("Logo added"); }
    catch { toast("That picture couldn't be opened. Try a PNG or JPG."); }
  } });
  const thumb = el("div", { class: "logo-thumb" }, ink ? el("img", { src: ink.thumb, alt: "The part of your logo we'll use" }) : el("span", {}, "Nothing found: try the other colour setting"));
  const range = el("input", { type: "range", min: 30, max: 230, step: 5, value: t.lt, "aria-label": "Detail", oninput: e => {     // quietly, so the slider keeps hold while it's dragged
    t.lt = +e.target.value; const k = inkOf(t);
    thumb.replaceChildren(k ? el("img", { src: k.thumb, alt: "The part of your logo we'll use" }) : el("span", {}, "Nothing found: try the other colour setting"));
    changed(true);
  } });
  return [
    el("div", { class: "logo-row" }, thumb, el("div", {},
      el("button", { type: "button", class: "btn primary", onclick: () => file.click() }, t.lg ? "Change logo" : "Upload your logo"), file,
      el("p", { class: "hint small" }, t.lg ? t.lg.n : "Showing a sample logo: upload yours"))),
    el("div", { class: "label" }, "Your logo is"),
    el("div", { class: "seg" }, ...[[0, "Dark on light", "e.g. black on white"], [1, "Light on dark", "e.g. white on black"]].map(([v, a, b]) =>
      el("button", { type: "button", class: (t.li ? 1 : 0) === v ? "on" : "", onclick: () => { t.li = v; changed(); } }, a, el("small", {}, b)))),
    el("div", { class: "label" }, "Detail"), el("div", { class: "range-row" }, el("small", {}, "Less"), range, el("small", {}, "More"))];
}
function setKind(t, k) {
  if (t.k === k) return;
  t.k = k;
  if (k === "name") { t.st = "words"; if (!t.l[0].x.trim() || t.l[0].x === "The Smiths") t.l[0] = { x: "Mia", f: "lilita" }; }
  if (k === "shape" && t.st === "details") t.st = "words";
  if (k === "char") t.st = "none";
  if (k === "animal") t.st = K.PLAIN.includes(t.a) ? "none" : "details";
  if (k === "stencil") { if (!["words", "logo", "animal", "pattern"].includes(t.sm)) t.sm = "words"; if (!K.SHAPES[t.s] || K.SHAPES[t.s].group !== "Classic") t.s = "circle"; }
  t.z = sizeOk(t);
  if (k === "logo") { t.st = "words"; t.b = 1; if (!K.SHAPES[t.s] || K.SHAPES[t.s].group !== "Classic") t.s = "circle"; }
  if ((k === "char" || k === "animal" || k === "logo") && t.l[0].x === "The Smiths") t.l[0] = { x: "", f: "poppins" };
}
// the chunky fonts that make good letter cookies (no thin scripts)
const chunky = () => Picker.groupsOf(Object.fromEntries(Object.entries(F).filter(([k, f]) => f.group === "Bold and strong" || f.group === "Round and fun" || ["ultra", "caprasimo", "righteous"].includes(k))));

// ---- tiles: little pictures of each choice, drawn by the shape maker itself (made once) ----
const tiles = new Map();
function maskTile(key, make) {
  if (!tiles.has(key)) {
    try {
      const O = make(), src = toImg(O.m, O.cols, O.rows);
      const c = document.createElement("canvas"); c.width = c.height = 88;
      const g = c.getContext("2d"), k = Math.min(80 / src.width, 80 / src.height), w = src.width * k, h = src.height * k;
      g.drawImage(src, (88 - w) / 2, (88 - h) / 2, w, h);
      tiles.set(key, c.toDataURL());
    } catch (e) { console.error(e); tiles.set(key, ""); }
  }
  return el("span", { class: "orn-icon", style: `-webkit-mask-image:url(${tiles.get(key)});mask-image:url(${tiles.get(key)})`, "aria-hidden": "true" });
}
function toImg(m, cols, rows) {
  // crop to the shape, white where it is
  let x0 = cols, x1 = 0, y0 = rows, y1 = 0;
  for (let i = 0; i < m.length; i++) if (m[i]) { const x = i % cols, y = (i - x) / cols; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const w = Math.max(1, x1 - x0 + 1), h = Math.max(1, y1 - y0 + 1), c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d"), img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = m[(y + y0) * cols + x + x0], j = (y * w + x) * 4; img.data[j] = img.data[j + 1] = img.data[j + 2] = 255; img.data[j + 3] = v ? 255 : 0; }
  g.putImageData(img, 0, 0); return c;
}
const base = () => ({ ...engineItem(newItem()), z: "M" });
const logoTile = t => { const ink = inkOf(t); return ink ? el("img", { class: "logo-tile", src: ink.thumb, alt: "" }) : el("span", { class: "orn-icon" }); };
const kindTile = k => k === "stencil" ? stencilTile() : maskTile("k:" + k, () => K.outline(k === "logo" ? { ...base(), k, lo: 1, logo: inkOf({ li: 0, lt: 140 }) } : k === "name" ? { ...base(), k, l: [{ x: "Mia", font: fontOf("lilita") }] } : k === "char" ? { ...base(), k, ch: "A", font: fontOf("luckiest") } : k === "animal" ? { ...base(), k, a: "Koala" } : { ...base(), k, s: "fluted" }, 0.6));
const patternTile = n => maskTile("p:" + n, () => { const c = document.createElement("canvas"); c.width = c.height = 96; const g = c.getContext("2d"); g.fillStyle = "#fff"; K.drawEmoteIn(g, K.emote(n), 8, 8, 80, 80);
  const d = g.getImageData(0, 0, 96, 96).data, m = new Uint8Array(96 * 96); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 127 ? 1 : 0; return { m, cols: 96, rows: 96 }; });
const stencilTile = () => maskTile("k:stencil", () => { const b = K.build({ ...base(), k: "stencil", s: "circle", z: "S", sm: "pattern", pi: "Heart", pd: 0 }, 0.5), m = b.O.m.map((v, i) => v && !b.cut[i] ? 1 : 0); return { m, cols: b.O.cols, rows: b.O.rows }; });
const shapeTile = s => maskTile("s:" + s, () => K.outline({ ...base(), k: "shape", s }, 0.6));
const animalTile = a => maskTile("a:" + a, () => K.outline({ ...base(), k: "animal", a }, 0.6));
const onPhone = () => matchMedia("(pointer: coarse)").matches;

function lineCard(l, o) {
  const input = el("input", { type: "text", value: l.x, maxlength: o.max, placeholder: o.placeholder, autocomplete: "off", autocapitalize: "words", "aria-label": o.aria,
    oninput: e => { l.x = e.target.value; changed(true); fonts.refresh(); } });
  let caret = null;
  for (const ev of ["keyup", "click", "input"]) input.addEventListener(ev, () => { caret = input.selectionStart; });
  const insert = ch => {
    const p = caret ?? input.value.length;
    if ((input.value + ch).length > o.max + 4) return;
    l.x = input.value.slice(0, p) + ch + input.value.slice(p); input.value = l.x; caret = p + ch.length;
    changed(true); fonts.refresh();
    if (!onPhone()) { input.focus(); input.setSelectionRange(p + ch.length, p + ch.length); }
    toast("Icon added");
  };
  const fonts = Picker.fonts({ groups: Picker.groupsOf(F), value: l.f, sample: () => (l.x.trim() || o.sample).slice(0, 14), onPick: k => { l.f = k; changed(); }, label: o.fontLabel });
  const icons = Picker.icons({ onPick: e => insert(e.ch) });
  return el("div", { class: "line" }, o.head ? el("div", { class: "line-head" }, o.head) : null, input, el("div", { class: "pick-pair" }, fonts.root, icons.root));
}

// ---- preview ----
let timer = 0;
function changed(quiet) {
  save();
  if (!quiet) render(); else refreshLabels();
  clearTimeout(timer); timer = setTimeout(draw, quiet ? 160 : 0);
}
function refreshLabels() {
  const i = state.cur, t = cur(), name = label(t, i), tab = $("#tabs").children[i], row = $("#orderList").children[i];
  if (tab) { const n = [...tab.childNodes].find(c => c.nodeType === 3); if (n) n.textContent = name; }
  if (row) { row.querySelector("b").textContent = `${i + 1}. ${name}`; row.querySelector("small").textContent = describe(t); }
  $("#nowKind").textContent = K.KINDS[t.k];
  $("#nowDesign").textContent = t.k === "name" ? t.l[0].x.trim() : thing(t);
  $("#nowStamp").textContent = stampText(t);
  $("#nowSize").textContent = SIZE_NAMES[t.z];
  $("#nowColour").textContent = K.hasStamp(t) && t.d !== t.c ? `${t.c}, ${t.d}` : t.c;
  const p = K.orderPrice(state.items), n = state.items.length;
  const it = state.items.some(x => x.k === "stencil") ? "item" : "cutter";
  $("#orderCount").textContent = `${n} ${it}${n > 1 ? "s" : ""}`;
  $("#barSum").replaceChildren(el("b", {}, SAMPLER ? "Coming soon" : money(p.total)), p.off ? `${n} ${it}s, 10% off for a set` : `${n} ${it}${n > 1 ? "s" : ""} in this order${n < K.SET_AT ? ` · ${K.SET_AT}+ are 10% off` : ""}`);
}

// 3D: the parts as they're used, side by side (cutter edge-down, stamp face-up), at true size against a fixed camera
const VIEW_S = 0.5;
function place(mesh, dx, dy) {
  if (!mesh) return null;
  const v = mesh.verts, out = new Array(v.length);
  for (let i = 0; i < v.length; i += 3) { out[i] = (v[i] + dx) * VIEW_S; out[i + 1] = (v[i + 1] + dy) * VIEW_S; out[i + 2] = v[i + 2] * VIEW_S; }
  return { verts: out, tris: mesh.tris };
}
let drawing = false, drawAgain = false;
async function draw() {
  if (drawing) { drawAgain = true; return; }
  drawing = true;
  try {
    const t = cur(), fontsUsed = [...t.l.map(l => l.f), t.cf];
    await Promise.all(fontsUsed.map(k => F[k] && document.fonts.load(`${F[k].weight} 40px "${F[k].web}"`, "Aa").catch(() => {})));
    await ensureLogo(t);
    if (t.k === "name" && !sizesFor(t).includes(t.z)) { t.z = sizesFor(t).pop(); save(); render(); toast("That name is at its full width, so a bigger size wouldn't make it any bigger"); }
    const ei = engineItem(t), b = K.build(ei, 0.14);
    if (usesLogo(t) && !ei.logo) b.warn.unshift("We can't find your logo in that picture. Try the other \"Your logo is\" setting, or move Detail.");
    else if (usesLogo(t) && t.lg && !logoSrc.has(t.lg.h)) b.warn.unshift(`Your logo (${t.lg.n}) isn't on this device, so a sample is showing. Upload it again to see it.`);
    last = b;
    if (b.stencil) {
      const P = b.parts, sc = Math.min(VIEW_S, 120 / Math.max(b.w, b.h)), at = m => m && { verts: m.verts.map(v => v * sc), tris: m.tris };
      $("#meta").textContent = `Stencil about ${Math.round(b.w)} × ${Math.round(b.h)} mm · ${K.SHEET_T} mm thin with a stiff rim${SAMPLER ? "" : ` · ${money(K.itemPrice(t))}`}`;
      $("#warn").hidden = !b.warn.length; $("#warn").textContent = b.warn[0] || "";
      if (view && P.sheet) {
        const c = hexRgb(colourOf(t.c)[1]);
        view.setBase(Tags.soup(at(P.sheet)), { H: (K.SHEET_T + K.RIM_T) * sc, R: 44, outerAt: () => 1e9, bandLo: 0, bandHi: 0 });
        view.setScene({ color: c, color2: c, mode: 0, wall: null, floor: null, part: at(P.rim), partKind: 2, partColor: c, more: [], sink: 0 });
      }
      drawCookie(b, t); return;
    }
    const P = b.parts, stamp = !!P.plate, W = b.w + 10, H = b.h + 10, gap = 6;   // the cookie plus its lip (the working picture can be much bigger)
    const side = W <= 125;   // wide name cutters: the stamp goes in front instead of beside
    const cd = stamp ? (side ? [-(W / 2 + gap / 2) + 2, 0] : [0, H / 2 + gap / 2]) : [0, 0];
    const sd = stamp ? (side ? [W / 2 + gap / 2 - 2, 0] : [0, -(H / 2 + gap / 2)]) : [0, 0];
    $("#meta").textContent = `Cookie about ${Math.round(b.w)} × ${Math.round(b.h)} mm · cutter ${K.HEIGHT} mm deep${stamp ? " · stamp included" : ""}${SAMPLER ? "" : ` · ${money(K.itemPrice(t))}`}`;
    $("#warn").hidden = !b.warn.length; $("#warn").textContent = b.warn[0] || "";
    if (view && P.lip) {
      const c = hexRgb(colourOf(t.c)[1]), d = hexRgb(colourOf(t.d)[1]);
      view.setBase(Tags.soup(place(P.edge, ...cd), place(P.body, ...cd), place(P.lip, ...cd), place(P.bars, ...cd)), { H: K.HEIGHT * VIEW_S, R: 44, outerAt: () => 1e9, bandLo: 0, bandHi: 0 });
      view.setScene({ color: c, color2: c, mode: 0, wall: null, floor: null, part: place(P.plate, ...sd), partKind: 2, partColor: d, more: [{ mesh: place(P.relief, ...sd), color: d }], sink: 0 });
    }
    drawCookie(b, t);
  } catch (e) { console.error(e); }
  finally { drawing = false; if (drawAgain) { drawAgain = false; draw(); } }
}

// "Your cookie": baked dough, browned at the edge, with the stamp pressed in (reading the right way round)
function drawCookie(b, t) {
  if (b.stencil) return drawDusted(b, t);
  const cv = $("#cookie"), O = b.O, { cols, rows, m } = O, Din = b.Din, cell = O.cell;
  const pressed = b.design && b.plate ? b.design : null;
  const img = new ImageData(cols, rows), D = img.data, sh = Math.max(1, Math.round(0.7 / cell));
  const dough = [222, 172, 108], edgeCol = [176, 112, 52];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < m.length; i++) {
    if (!m[i]) { D[i * 4 + 3] = 0; continue; }
    const x = i % cols, dmm = Din[i] * cell;
    const e = Math.max(0, 1 - dmm / 3.2) ** 1.6;                                // browned towards the edge
    let r = dough[0] + (edgeCol[0] - dough[0]) * e, g = dough[1] + (edgeCol[1] - dough[1]) * e, bl = dough[2] + (edgeCol[2] - dough[2]) * e;
    const n = (rnd() - 0.5) * 14; r += n; g += n; bl += n * 0.8;               // a little crumb texture
    if (pressed) {
      const inP = pressed[i], up = i - sh * cols - sh >= 0 && x >= sh ? pressed[i - sh * cols - sh] : 0, dn = i + sh * cols + sh < m.length && x + sh < cols ? pressed[i + sh * cols + sh] : 0;
      if (inP) { const k = up ? 0.86 : 0.66; r *= k; g *= k; bl *= k; }      // pressed in: darker, deepest under the top-left wall
      else if (dn) { r = r * 0.8 + 255 * 0.2; g = g * 0.8 + 240 * 0.2; bl = bl * 0.8 + 210 * 0.2; }   // lit rim
    }
    D[i * 4] = r; D[i * 4 + 1] = g; D[i * 4 + 2] = bl; D[i * 4 + 3] = 255;
  }
  const src = document.createElement("canvas"); src.width = cols; src.height = rows; src.getContext("2d").putImageData(img, 0, 0);
  const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * dpr) || 600, h = Math.round(cv.clientHeight * dpr) || 400;
  cv.width = w; cv.height = h;
  const g = cv.getContext("2d"); g.clearRect(0, 0, w, h);
  // at true size: the view always spans 170 mm, so a Large cookie looks bigger than a Small one
  const k = Math.min(w, h * 1.25) / 170 * cell, ox = (w - cols * k) / 2, oy = (h - rows * k) / 2;
  if (O.stick) {      // a paper stick going up into the tab
    const s = k / cell, sw = K.STICK.stick * s, sx = ox + O.stick.x * s - sw / 2, sy = oy + (O.stick.y - 14) * s;
    g.save(); g.fillStyle = "#f4f1ea"; g.shadowColor = "rgba(0,0,0,.25)"; g.shadowBlur = 8 * dpr; g.shadowOffsetY = 3 * dpr;
    g.beginPath(); g.roundRect(sx, sy, sw, 70 * s, sw / 2); g.fill(); g.restore();
  }
  g.save(); g.shadowColor = "rgba(0,0,0,.28)"; g.shadowBlur = 18 * dpr; g.shadowOffsetY = 6 * dpr;
  g.imageSmoothingEnabled = true; g.drawImage(src, ox, oy, cols * k, rows * k); g.restore();
}

// a stencil's result: the cookie, coffee or cake with icing sugar (or cocoa) where the holes were
function drawDusted(b, t) {
  const cv = $("#cookie"), { cols, rows, cell } = b.O, win = b.win, cut = b.cut;
  const coffee = t.z === "CU", cake = isCake(t.z);
  // what it's dusted on, inside the window and round it (the treat is a little bigger than the stencil's window)
  const base = coffee ? [214, 178, 134] : cake ? [86, 52, 34] : [222, 172, 108], rimC = coffee ? [120, 72, 40] : cake ? [64, 36, 22] : [176, 112, 52];
  const dust = coffee ? [92, 52, 30] : [252, 250, 246];
  const D2 = (() => { const out = new Float32Array(win.length); let x0 = cols, x1 = 0, y0 = rows, y1 = 0;
    for (let i = 0; i < win.length; i++) if (win[i]) { const x = i % cols, y = (i - x) / cols; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2, grow = (cake || coffee ? 6 : 3) / cell;
    // the treat: the window's shape for cookies, a round cake or cup otherwise
    for (let i = 0; i < win.length; i++) { const x = i % cols, y = (i - x) / cols; out[i] = Math.hypot((x - cx) / (rx + grow), (y - cy) / (ry + grow)); }
    return { out, round: cake || coffee || t.s === "circle" || t.s === "fluted" };
  })();
  const img = new ImageData(cols, rows), D = img.data;
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < win.length; i++) {
    const r0 = D2.out[i], inTreat = D2.round ? r0 <= 1 : win[i];
    if (!(inTreat || win[i])) { D[i * 4 + 3] = 0; continue; }
    const e = D2.round ? Math.max(0, (r0 - 0.82) / 0.18) ** 1.4 : 0;
    let r = base[0] + (rimC[0] - base[0]) * e, g = base[1] + (rimC[1] - base[1]) * e, bl = base[2] + (rimC[2] - base[2]) * e;
    const n = (rnd() - 0.5) * (coffee ? 8 : 14); r += n; g += n; bl += n * 0.8;
    if (cut[i] && win[i]) { const k = 0.82 + rnd() * 0.18; r = r * (1 - k) + dust[0] * k; g = g * (1 - k) + dust[1] * k; bl = bl * (1 - k) + dust[2] * k; }
    D[i * 4] = r; D[i * 4 + 1] = g; D[i * 4 + 2] = bl; D[i * 4 + 3] = 255;
  }
  const src = document.createElement("canvas"); src.width = cols; src.height = rows; src.getContext("2d").putImageData(img, 0, 0);
  const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * dpr) || 600, h = Math.round(cv.clientHeight * dpr) || 400;
  cv.width = w; cv.height = h;
  const g = cv.getContext("2d"); g.clearRect(0, 0, w, h);
  const span = Math.max(170, b.w * 1.32), k = Math.min(w, h * 1.25) / span * cell, ox = (w - cols * k) / 2, oy = (h - rows * k) / 2;
  if (coffee) {    // the cup round the froth
    const R = (b.window.w / 2 + 14) / cell * k;
    g.save(); g.fillStyle = "#f4f1ea"; g.shadowColor = "rgba(0,0,0,.25)"; g.shadowBlur = 18 * dpr; g.shadowOffsetY = 6 * dpr;
    g.beginPath(); g.arc(w / 2, h / 2, R, 0, Math.PI * 2); g.fill(); g.restore();
  }
  g.save(); g.shadowColor = "rgba(0,0,0,.28)"; g.shadowBlur = coffee ? 0 : 18 * dpr; g.shadowOffsetY = coffee ? 0 : 6 * dpr;
  g.imageSmoothingEnabled = true; g.drawImage(src, ox, oy, cols * k, rows * k); g.restore();
}

function addItem() {
  if (state.items.length >= MAX_ITEMS) return;
  const t = newItem(cur());
  if (t.k === "char") t.ch = nextChar(t.ch); else t.l.forEach((l, i) => { if (!(t.k === "shape" && i === 1)) l.x = ""; });
  state.items.push(t); state.cur = state.items.length - 1; changed();
  steps.open("stepDesign");
  toast(`Cutter ${state.items.length} added`);
}
// a list of names: one copy of the cutter on screen for each
let listLine = 0;
const listNames = () => $("#listText").value.split(/[\n,]+/).map(x => x.trim()).filter(Boolean).slice(0, MAX_ITEMS);
function openList() {
  const t = cur();
  $("#listText").value = ""; $("#listCount").textContent = "";
  const two = t.k === "shape" || t.k === "stencil";
  listLine = two && t.l[1].x.trim() ? 1 : 0;
  $("#listWhere").hidden = !two;
  document.querySelectorAll("#listLine button").forEach(x => x.classList.toggle("on", +x.dataset.v === listLine));
  $("#listDlg").showModal(); $("#listText").focus();
}
function addList() {
  const names = listNames(), room = MAX_ITEMS - state.items.length;
  if (!names.length) { $("#listCount").textContent = "Type at least one name."; return; }
  const base = cur(), add = names.slice(0, room);
  for (const nm of add) {
    const t = newItem(base);
    if (t.k === "char" || t.k === "animal") t.st = "words";
    if (t.k === "stencil") t.sm = "words";
    t.l[t.k === "shape" || t.k === "stencil" ? listLine : 0].x = nm;
    if (t.k === "name" && !sizesFor(t).includes(t.z)) t.z = sizesFor(t).pop();
    state.items.push(t);
  }
  state.cur = state.items.length - 1; $("#listDlg").close(); changed();
  toast(add.length < names.length ? `Added ${add.length}: an order holds up to ${MAX_ITEMS}` : `Added ${add.length} cutter${add.length > 1 ? "s" : ""}`);
}
// the next letter or number, so an alphabet or a name is quick to add
const nextChar = c => /^[A-Ya-y0-8]$/.test(c) ? String.fromCharCode(c.charCodeAt(0) + 1) : c;

// ---- codes ----
const designNow = () => ({ n: state.orderName || "", o: state.items });
const summary = () => state.items.map((t, i) => `${state.items.length > 1 ? i + 1 + ". " : ""}${t.k === "name" ? `"${t.l[0].x.trim()}" ` : ""}${describe(t)}`).join(" | ");
function askName() {
  const empty = state.items.findIndex(t => (t.k === "name" && !t.l[0].x.trim()) || (t.k === "char" && !t.ch) || (usesLogo(t) && !t.lg) || (t.k === "stencil" && t.sm === "words" && !words(t).length));
  if (empty >= 0) { const k = state.items[empty].k; state.cur = empty; changed(); const e = state.items[empty]; steps.open(e.k === "stencil" ? "stepStamp" : "stepDesign"); toast(`${e.k === "stencil" ? "Stencil" : "Cutter"} ${empty + 1} needs its ${k === "name" ? "name" : usesLogo(e) ? "logo uploaded" : k === "stencil" ? "words" : "letter"}`); return; }
  // words or a picture that don't fit would be left off the print, so they can't be ordered like that
  const misfit = state.items.findIndex(t => !usesLogo(t) && K.build(engineItem(t), 0.25).lost);
  if (misfit >= 0) { const e = state.items[misfit]; state.cur = misfit; changed(); steps.open("stepStamp"); toast(`The words or picture don't fit on ${e.k === "stencil" ? "stencil" : "cutter"} ${misfit + 1}. Try fewer words or a bigger size`); return; }
  const p = K.orderPrice(state.items);
  $("#orderName").value = state.orderName || ""; $("#nameErr").textContent = "";
  $("#nameSummary").textContent = `Your order: ${state.items.length} cutter${state.items.length > 1 ? "s" : ""}${SAMPLER ? "" : `, ${money(p.total)}${p.off ? ` (${money(p.off)} set discount)` : ""}`}. ${summary()}`;
  $("#nameDlg").showModal(); $("#orderName").focus();
}
function nameDone() {
  const v = $("#orderName").value.trim();
  if (!v) { $("#nameErr").textContent = "Please add your name."; $("#orderName").focus(); return; }
  state.orderName = v; save(); $("#nameDlg").close(); showCode();
}
function showCode() {
  const code = K.encode(designNow());
  $("#codeText").textContent = code;
  $("#codeSummary").textContent = `Order for ${state.orderName}: ${summary()}`;
  const files = [...new Set(state.items.filter(t => usesLogo(t) && t.lg).map(t => t.lg.n))];
  $("#logoNote").hidden = !files.length;
  if (files.length) $("#logoNote").replaceChildren("Please send us your logo file too: ", el("b", {}, files.join(", ")), ". The code holds your design, but not the picture itself. We'll send you a proof before we print.");
  history.replaceState(null, "", "#" + code);
  $("#codeDlg").showModal();
}
async function copy(text, msg) {
  try { await navigator.clipboard.writeText(text); toast(msg); }
  catch { const r = document.createRange(); r.selectNodeContents($("#codeText")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast("Selected: press copy on your keyboard"); }
}
const known = n => data.colours.some(c => c[0] === n);
function tidy(t) {
  const o = { ...newItem(), ...t };
  if (!SAMPLER) { if (o.k === "logo") o.k = "shape"; if (o.sm === "logo") o.sm = "words"; }   // logos need artwork, so they aren't sold through the cart
  if (!K.KINDS[o.k]) o.k = "shape"; if (!K.SHAPES[o.s]) o.s = "fluted"; if (!K.ANIMALS.includes(o.a)) o.a = "Koala";
  o.p = o.p ? 1 : 0;
  if (!["words", "logo", "animal", "pattern"].includes(o.sm)) o.sm = "words"; if (!K.emote(o.pi)) o.pi = "Snowflake"; o.pd = [0, 1, 2].includes(+o.pd) ? +o.pd : 1;
  if (o.k === "stencil" && K.SHAPES[o.s].group !== "Classic") o.s = "circle";
  o.lg = t.lg && typeof t.lg.h === "string" ? { n: String(t.lg.n || "logo").slice(0, 60), h: t.lg.h.slice(0, 16) } : null;
  o.lo = o.lo ? 1 : 0; o.li = o.li ? 1 : 0; o.lt = Math.min(230, Math.max(30, +o.lt || 140)); o.lk = o.lk === 0 ? 0 : 1; if (!["words", "details", "none"].includes(o.st)) o.st = "words"; if (!F[o.cf]) o.cf = "luckiest";
  o.l = [0, 1].map(i => ({ x: String((t.l && t.l[i] && t.l[i].x) || ""), f: F[t.l && t.l[i] && t.l[i].f] ? t.l[i].f : "poppins" }));
  o.z = sizeOk(o); if (o.k === "animal" && o.st === "details" && K.PLAIN.includes(o.a)) o.st = "none";
  if (!known(o.c)) o.c = pick("Red"); if (!known(o.d)) o.d = o.c;
  return o;
}
function openCode(text) {
  const d = K.decode(text);
  state.items = (d.o || []).slice(0, MAX_ITEMS).map(tidy);
  if (!state.items.length) throw new Error("empty");
  state.cur = 0; if (d.n) state.orderName = d.n;
  changed();
}

let toastTimer = 0;
function toast(t) { const x = $("#toast"); x.textContent = t; x.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => x.hidden = true, 2600); }
function save() { try { localStorage.setItem("rt3d-cookie-designer", JSON.stringify(state)); } catch { } }
function setShow(v) {
  show = v; $("#view").hidden = v !== "3d"; $("#cookie").hidden = v !== "cookie"; $("#spinHint").hidden = v !== "3d";
  document.querySelectorAll("#viewSwitch button").forEach(x => x.classList.toggle("on", x.dataset.v === v));
  if (v === "cookie" && last) drawCookie(last, cur()); else if (view) view.draw();
}

async function init() {
  data = await (await fetch("data.json", { cache: "no-cache" })).json();
  await Picker.loadFonts(Object.values(F));
  steps = Picker.steps();
  document.querySelectorAll("#colourFor button").forEach(x => x.onclick = () => { colourFor = x.dataset.v; render(); });
  document.querySelectorAll("#viewSwitch button").forEach(x => x.onclick = () => setShow(x.dataset.v));
  view = View3D.create($("#view"), { yaw: 0.3, pitch: 0.78 });
  if (!view) { $("#warn").hidden = false; $("#warn").textContent = "Your browser can't show 3D, but you can still see your cookie and make your code."; setShow("cookie"); }
  let loaded = false;
  if (location.hash.includes("RTK1-")) { try { openCode(decodeURIComponent(location.hash)); loaded = true; } catch { } }
  if (!loaded) {
    try { const s = JSON.parse(localStorage.getItem("rt3d-cookie-designer") || "null"); if (s && Array.isArray(s.items) && s.items.length) { state.items = s.items.slice(0, MAX_ITEMS).map(tidy); state.cur = s.cur | 0; state.orderName = s.orderName; } } catch { }
    if (!state.items.length) state.items = [newItem()];
    state.cur = Math.min(Math.max(state.cur, 0), state.items.length - 1);
  }
  document.querySelectorAll("#ring button").forEach(x => x.onclick = () => { cur().b = +x.dataset.v; changed(); });
  $("#addItem2").onclick = addItem;
  document.querySelectorAll("#pop button").forEach(x => x.onclick = () => { cur().p = +x.dataset.v; changed(); });
  document.querySelectorAll("#thick button").forEach(x => x.onclick = () => { cur().lk = +x.dataset.v; changed(); });
  $("#addList").onclick = openList;
  $("#listOk").onclick = addList;
  $("#listCancel").onclick = () => $("#listDlg").close();
  $("#listText").addEventListener("input", () => { const n = listNames().length; $("#listCount").textContent = n ? `${n} name${n > 1 ? "s" : ""}` : ""; });
  document.querySelectorAll("#listLine button").forEach(x => x.onclick = () => { listLine = +x.dataset.v; document.querySelectorAll("#listLine button").forEach(y => y.classList.toggle("on", y === x)); });
  $("#getCode").onclick = askName;
  $("#nameOk").onclick = nameDone;
  $("#nameBack").onclick = () => $("#nameDlg").close();
  $("#orderName").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); nameDone(); } });
  $("#copyCode").onclick = () => copy($("#codeText").textContent, "Code copied");
  $("#copyLink").onclick = () => copy(location.href.split("#")[0] + "#" + $("#codeText").textContent, "Link copied");
  $("#closeCode").onclick = () => $("#codeDlg").close();
  $("#openCode").onclick = () => { $("#loadText").value = ""; $("#loadErr").textContent = ""; $("#loadDlg").showModal(); };
  $("#loadCancel").onclick = () => $("#loadDlg").close();
  $("#loadOk").onclick = () => { try { openCode($("#loadText").value.trim()); $("#loadDlg").close(); toast("Design opened"); } catch { $("#loadErr").textContent = "That doesn't look like a cookie cutter code (RTK1-…)."; } };
  new ResizeObserver(() => { if (show === "cookie" && last) drawCookie(last, cur()); }).observe($("#cookie"));
  changed();
}
init();
