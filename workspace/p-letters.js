// Made by shopify-theme/gen-v2.mjs from customiser-v2: edit the files there, not this one.
// ---- letterview.js ----
// The 3D view of a row of wall letters, shared by Letter Studio, the customer designer and the front page: each letter has its
// own colour, lit as a soft matte surface or roughened for the fuzzy finish. Drag to turn it. Meshes come from loadPreview (the small letters\<font>\preview\X.bin).
"use strict";

const LetterView = (() => {
  // X.bin: u32 verts, u32 tris, f32 max x, y, z, then u16 x y z per vertex (0–65535 across each max), then u16 indices
  async function loadPreview(url) {
    const r = await fetch(url); if (!r.ok) throw new Error("no letter file " + url);
    const b = await r.arrayBuffer(), h = new DataView(b), nv = h.getUint32(0, true), nt = h.getUint32(4, true);
    const mx = [h.getFloat32(8, true), h.getFloat32(12, true), h.getFloat32(16, true)];
    const q = new Uint16Array(b, 20, nv * 3), idx = new Uint16Array(b, 20 + nv * 6, nt * 3), pos = new Float32Array(nv * 3);
    for (let i = 0; i < nv * 3; i++) pos[i] = q[i] / 65535 * mx[i % 3];
    return { pos, idx, norm: normals(pos, idx), w: mx[0], h: mx[1], t: mx[2] };
  }
  function normals(pos, idx) {
    const n = new Float32Array(pos.length);
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
      for (const k of [a, b, c]) { n[k] += x; n[k + 1] += y; n[k + 2] += z; }
    }
    for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
    return n;
  }
  const VS = `attribute vec3 p;attribute vec3 n;uniform mat4 m;uniform mat4 vp;varying vec3 N;varying vec3 P;
    void main(){vec4 w=m*vec4(p,1.);P=w.xyz;N=mat3(m[0].xyz,m[1].xyz,m[2].xyz)*n;gl_Position=vp*w;}`;
  const FS = `precision mediump float;varying vec3 N;varying vec3 P;uniform vec3 col;uniform vec3 eye;uniform float fuzz;uniform float shine;
    float rnd(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
    void main(){vec3 n=normalize(N);if(fuzz>0.){vec3 q=floor(P*2.6);n=normalize(n+fuzz*(vec3(rnd(q),rnd(q+3.1),rnd(q+7.7))-.5));}
      vec3 v=normalize(eye-P),l=normalize(vec3(-.45,.65,.75)),l2=normalize(vec3(.7,-.15,.5));
      float d=max(dot(n,l),0.)*.68+max(dot(n,l2),0.)*.2+.3;
      float s=shine*(pow(max(dot(n,normalize(l+v)),0.),28.)*.42+pow(max(dot(n,normalize(l2+v)),0.),16.)*.1);
      float f=shine*pow(1.-max(dot(n,v),0.),4.)*.18;
      gl_FragColor=vec4(col*d+vec3(s+f),1.);}`;
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };

  function create(canvas) {
    const gl = canvas.getContext("webgl", { antialias: true, alpha: true, preserveDrawingBuffer: true }); if (!gl) return null;
    if (!gl.getExtension("OES_element_index_uint")) { /* 16-bit indices are all we use */ }
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    const U = n => gl.getUniformLocation(pr, n), aP = gl.getAttribLocation(pr, "p"), aN = gl.getAttribLocation(pr, "n");
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.clearColor(0, 0, 0, 0);
    const buffers = new Map();
    const bufs = mesh => {
      if (buffers.has(mesh)) return buffers.get(mesh);
      const make = (type, data) => { const b = gl.createBuffer(); gl.bindBuffer(type, b); gl.bufferData(type, data, gl.STATIC_DRAW); return b; };
      const o = { p: make(gl.ARRAY_BUFFER, mesh.pos), n: make(gl.ARRAY_BUFFER, mesh.norm), i: make(gl.ELEMENT_ARRAY_BUFFER, mesh.idx), count: mesh.idx.length };
      buffers.set(mesh, o); return o;
    };
    let items = [], yaw = -0.16, pitch = 0.12, W = 100, H = 120;
    function draw() {
      const dpr = Math.min(devicePixelRatio || 1, 2), cw = Math.max(2, canvas.clientWidth * dpr | 0), ch = Math.max(2, canvas.clientHeight * dpr | 0);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      gl.viewport(0, 0, cw, ch); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const asp = cw / ch, f = 1 / Math.tan(0.28), span = Math.max(H * 1.28, W * 1.2 / asp), dist = span * f / 2 + 40;
      const P = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, -1.001, -1, 0, 0, -2 * dist * 0.01, 0]);
      const eyeDir = [Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)], eye = eyeDir.map(v => v * dist);
      // camera looks at the row's middle, world Y up
      const z = eyeDir, xl = Math.hypot(z[2], z[0]) || 1, x = [z[2] / xl, 0, -z[0] / xl], y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
      const V = new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * eye[0] + x[1] * eye[1] + x[2] * eye[2]), -(y[0] * eye[0] + y[1] * eye[1] + y[2] * eye[2]), -(z[0] * eye[0] + z[1] * eye[1] + z[2] * eye[2]), 1]);
      gl.uniformMatrix4fv(U("vp"), false, mul(P, V)); gl.uniform3fv(U("eye"), eye);
      // a letter is one mesh, or (2026-11-24, donut letters) parts: [{ mesh, colour }] drawn in the same place, sized by it.mesh
      for (const it of items) for (const pt of (it.parts || [it])) {
        const b = bufs(pt.mesh), s = it.scale || 1;
        gl.uniformMatrix4fv(U("m"), false, new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, it.x, it.y, -12 * s, 1]));
        gl.uniform3fv(U("col"), pt.colour); gl.uniform1f(U("fuzz"), it.finish === "fuzzy" ? 1.1 : 0); gl.uniform1f(U("shine"), it.finish === "fuzzy" ? 0.25 : 1);
        gl.bindBuffer(gl.ARRAY_BUFFER, b.p); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, b.n); gl.enableVertexAttribArray(aN); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.i); gl.drawElements(gl.TRIANGLES, b.count, gl.UNSIGNED_SHORT, 0);
      }
    }
    let drag = null;
    canvas.addEventListener("pointerdown", e => { drag = [e.clientX, e.clientY, yaw, pitch]; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", e => { if (!drag) return; yaw = Math.max(-1.1, Math.min(1.1, drag[2] + (e.clientX - drag[0]) * 0.008)); pitch = Math.max(-0.8, Math.min(0.8, drag[3] + (e.clientY - drag[1]) * 0.008)); draw(); });
    canvas.addEventListener("pointerup", () => { drag = null; });
    if (window.ResizeObserver) new ResizeObserver(draw).observe(canvas);
    return {
      // items: [{ mesh, colour: [r, g, b], finish, scale, parts? }]: laid out side by side, centred
      set(list, gap = 7) {
        let total = list.reduce((a, it) => a + it.mesh.w * (it.scale || 1), 0) + gap * Math.max(0, list.length - 1), x = -total / 2;
        const tall = Math.max(120, ...list.map(it => it.mesh.h * (it.scale || 1)));
        items = list.map(it => { const s = it.scale || 1, o = { ...it, x, y: -it.mesh.h * s / 2 }; x += it.mesh.w * s + gap; return o; });
        W = total; H = tall; draw();
      },
      draw,
      // a slow, gentle sway for the front page (off when someone has asked for reduced motion, or is dragging)
      sway(amount = 0.34) {
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const t0 = performance.now();
        const tick = t => { if (!drag && document.visibilityState === "visible") { const s = (t - t0) / 1000; yaw = Math.sin(s * 0.45) * amount; pitch = 0.12 + Math.sin(s * 0.31) * 0.07; draw(); } requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
      },
      recolour(colours) { items.forEach((it, i) => { if (colours[i]) it.colour = colours[i]; }); draw(); },
      snapshot(size) { draw(); const c = document.createElement("canvas"); c.width = size; c.height = Math.round(size * canvas.height / canvas.width); c.getContext("2d").drawImage(canvas, 0, 0, c.width, c.height); return c; },
    };
  }
  return { loadPreview, create };
})();

// ---- product.js ----
// Wall letters for the RT3D workspace (customiser v2, 2026-12-11). Each letter is its own part with its own colour. The
// letters themselves are Letter Studio's small preview files, RTL1- codes come from code.js.
// prices: a copy of the shop's on 2026-12-11, in cents, for this preview only (by size and number of letters)
"use strict";

const Product = (() => {
  const D = DesignCode, { ICON } = Shapes, TALL = { S: 80, M: 120, L: 160 }, NAMES = { S: "Small", M: "Medium", L: "Large" }, GAP = 12, NONE = { x: 0, y: 0, a: 0 }, copy = x => JSON.parse(JSON.stringify(x));
  const PRICES = { S: [1295, 1895, 2495, 3095, 3695], M: [1445, 2045, 2645, 3245, 3845], L: [1595, 2195, 2795, 3395, 3995] }, BANDS = [5, 8, 11, 14, 16], PARTS = ["dough", "icing", "sprinkles_A", "sprinkles_B"];
  let colours = [], sizes = {}; const known = n => colours.some(c => c[0] === n), hex = n => (colours.find(c => c[0] === n) || colours[0])[1], pick = (...n) => n.find(known) || colours[0][0];
  const setOf = w => D.letterSet({ f: w.f, e: w.e || "matte" }), textured = e => D.LETTER_TEXTURES.includes(e), sprinkles = w => w.s || D.DONUT_SPRINKLES;

  // ---- the letters ----
  const files = new Map(), file = (set, ch) => { const k = set + ch; if (!files.has(k)) files.set(k, LetterView.loadPreview(`letters/${set}/preview/${ch}.bin`).catch(e => { files.delete(k); throw e; })); return files.get(k); };
  const scaled = (m, k, key) => Shapes.keep(`${key},${k}`, () => { const v = new Float32Array(m.pos.length); for (let i = 0; i < v.length; i++) v[i] = m.pos[i] * k; return { verts: v, tris: m.idx, soft: key.startsWith("contour") }; });
  const sizeOf = (w, ch) => { const s = (sizes[setOf(w)] || {})[ch] || { w: 100, h: 120, t: 30 }, k = TALL[w.z] / 120; return { w: s.w * k, h: s.h * k, t: s.t * k }; };
  function row(w, word = w.x) { let x = 0; const out = [...word].map(ch => { const s = sizeOf(w, ch), q = { ...s, x: x + s.w / 2 }; x += s.w + GAP; return q; }), wide = Math.max(0, x - GAP); for (const q of out) q.x -= wide / 2; return { list: out, wide }; }
  const idx = id => +String(id).slice(1), poseOf = (w, id) => { const q = id && id[0] === "a" && row(w).list[idx(id)]; return q ? { x: q.x, y: 0, a: 0, s: 1 } : null; };
  const long = mm => mm >= 1000 ? `${(mm / 1000).toFixed(2)} m` : `${Math.round(mm / 10)} cm`;

  async function build(w) {
    const word = w.x || "NAME", faint = !w.x, set = setOf(w), k = TALL[w.z] / 120, donut = w.e === "donut", { list, wide } = row(w, word), H = TALL[w.z], T = Math.max(...list.map(q => q.t));
    const got = await Promise.all([...word].map(ch => Promise.all((donut ? PARTS.map(p => `${ch}_${p}`) : [ch]).map(async n => [n, await file(set, n)]))));
    const parts = got.map((ms, i) => {
      const q = list[i], mesh = ms.map(([n, m]) => scaled(m, k, set + n)), bake = { x: q.w / 2, y: q.h / 2, a: 0 }, mask = Shapes.keep("lm" + Shapes.idOf(mesh[0]), () => Shapes.ofMesh([mesh[0]], 3)), c = w.c[i] || w.c[0], cols = donut ? [D.DONUT_DOUGH, c, ...sprinkles(w)] : [c];
      return { id: (faint ? "g" : "a") + i, kind: "letter", flow: !faint, shy: true, keep: faint, fixed: faint, text: "x", i: faint ? 0 : i, key: `${word[i]},${c}`, mm: H, top: 0, face: q.t, mask, bake, pose: { x: q.x, y: 0, a: 0, s: 1 }, grips: faint ? {} : { size: "steps" },
        rules: faint ? [] : [{ axis: "y", text: `${H / 10} cm`, box: [-wide / 2 - q.x, -H / 2, wide / 2 - q.x, H / 2] }, { axis: "x", text: `${long(wide)} across`, box: [-wide / 2 - q.x, -H / 2, wide / 2 - q.x, H / 2] }],
        list: mesh.map((m, j) => ({ name: "m" + j, key: Shapes.idOf(m), mesh: m, color: Shapes.rgb(hex(cols[j])), fuzz: w.e === "fuzzy" ? 1 : 0, alpha: faint ? 0.22 : 1 })) };
    });
    return { parts, w: wide + 20, h: H, unit: H, face: T, ground: { wallZ: 0 }, reach: Math.min(1400, Math.max(300, wide * 0.6)), wide: true, still: true, near: 0.5, leanIn: Math.min(2, Math.max(1, wide / 620)) };
  }
  function line(w) { const { list } = row(w), H = TALL[w.z] / 2, n = list.length, point = i => ({ x: !n ? 0 : i >= n ? list[n - 1].x + list[n - 1].w / 2 + GAP / 2 : list[i].x - list[i].w / 2 - GAP / 2, y: 0, a: 0 }); return { length: n, point, up: H, down: H, z: n ? list[0].t : 20 }; }

  // ---- changing letters: each keeps its colour when others come and go; a new one carries on the pattern ----
  function setWord(w, v) {
    const a = w.x, b = D.cleanWord(v); let i = 0, j = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    const all = [...new Set(w.c)], fresh = [], keep = w.c.slice(i, a.length - j); let last = i ? w.c[i - 1] : w.c[0]; for (let n = i; n < b.length - j; n++) { last = keep[n - i] || all[(all.indexOf(last) + (a.length ? 1 : n ? 1 : 0)) % all.length]; fresh.push(last); }
    w.c = b ? [...w.c.slice(0, i), ...fresh, ...(j ? w.c.slice(a.length - j, a.length) : [])] : [w.c[0]]; w.x = b;
  }
  function swap(w, i, j) { const c = [...w.x]; [c[i], c[j]] = [c[j], c[i]]; [w.c[i], w.c[j]] = [w.c[j], w.c[i]]; w.x = c.join(""); return { rename: { ["a" + i]: "a" + j, ["a" + j]: "a" + i } }; }
  function aim(w, what, x, y) {
    const { list } = row(w), H = TALL[w.z]; if (!list.length || Math.abs(y) > H * 1.1) return null; let b = 0; list.forEach((q, i) => { if (Math.abs(q.x - x) < Math.abs(list[b].x - x)) b = i; });
    if (what.id) return b === idx(what.id) ? null : { part: "a" + b, to: b, words: "Swap these letters" }; return { part: "a" + b, to: b, words: `Make it ${what.e.toLowerCase()}` };
  }
  const land = (w, what, a) => { if (what.id) return swap(w, idx(what.id), a.to); w.c[a.to] = what.e; return { id: a.part }; };
  function add(w, c, on) { if (on && poseOf(w, on)) { w.c[idx(on)] = c; return on; } w.c = w.c.map(() => c); return w.x ? "a0" : "g0"; }
  function drop(w, id) { const i = idx(id), x = [...w.x]; x.splice(i, 1); if (x.length) w.c.splice(i, 1); w.x = x.join(""); if (!w.x) w.c = [w.c[0]]; }
  function nudgeBy(w, id, dx) { const i = idx(id), j = i + Math.sign(dx); return !dx || j < 0 || j >= w.x.length ? null : swap(w, i, j); }

  // ---- toolbars ----
  const band = w => Math.max(0, BANDS.findIndex(b => w.x.length <= b)), sku = w => `RTL-${w.z}-${BANDS[band(w)]}${w.e === "donut" ? "-D" : textured(w.e) ? "-T" : ""}`, priceOf = w => Shapes.price(sku(w), PRICES[w.z][band(w)]);
  let cur = null;
  const sizePanel = w => ({ type: "choice", label: "How tall", items: Object.keys(TALL).map(v => ({ v, text: NAMES[v], small: `${TALL[v] / 10} cm tall · ${Shapes.money(priceOf({ ...w, z: v }))}` })), get: () => cur.z, set: (t, v) => { t.z = v; }, geo: true });
  const finishPanel = () => ({ type: "choice", label: "Finish", items: Object.entries(D.LETTER_FINISHES).map(([v, text]) => ({ v, text, small: textured(v) ? "In the round and bubbly letters" : "" })), get: () => cur.e, set: (t, v) => { t.e = v; if (textured(v)) t.f = "sniglet"; if (v === "donut") t.s = t.s || [...D.DONUT_SPRINKLES]; }, geo: true });
  const fontPanel = w => ({ type: "fonts", groups: [[textured(w.e) ? "Letters (a new shape goes back to matte)" : "Letters", Object.entries(D.LETTER_FONTS).map(([key, label]) => ({ key, label, ...D.LETTER_WEB[key] }))]], sample: w.x || "NAME", get: () => cur.f, set: (t, v) => { t.f = v; if (v !== "sniglet" && textured(t.e)) t.e = "matte"; }, geo: true });
  function tools(w, id) {
    cur = w; const type = { id: "edit", label: "Type", icon: ICON.edit, act: "edit" }; if (id[0] === "g") return [type]; const i = idx(id); if (i >= w.x.length) return [];
    return [type, { id: "colour", label: w.e === "donut" ? "Icing" : "Colour", dot: hex(w.c[i]), panel: [{ type: "colours", label: `This ${w.x[i]}`, get: () => cur.c[i], set: (t, v) => { t.c[i] = v; } }, w.x.length > 1 && { type: "button", text: "Use on every letter", set: t => { t.c = t.c.map(() => t.c[i]); } }].filter(Boolean) },
      w.e === "donut" && { id: "sprinkles", label: "Sprinkles", dot: hex(sprinkles(w)[0]), panel: [0, 1].map(k => ({ type: "colours", label: k ? "And" : "Sprinkles", get: () => sprinkles(cur)[k], set: (t, v) => { t.s = [...sprinkles(t)]; t.s[k] = v; } })) },
      { id: "font", label: "Letters", icon: ICON.font, panel: [fontPanel(w)] }, { id: "finish", label: "Finish", icon: ICON.knit, panel: [finishPanel()] }, { id: "size", label: "Size", icon: ICON.size, panel: [sizePanel(w)] }, { id: "delete", label: "Remove", act: "delete" }].filter(Boolean);
  }

  const blank = () => ({ x: "", f: "sniglet", z: "M", e: "matte", c: [pick("Pastel Rose", "Pink")] });
  const tidy = it => { const x = D.cleanWord(it.x), c = (Array.isArray(it.c) ? it.c : []).map(n => known(n) ? n : blank().c[0]), e = D.LETTER_FINISHES[it.e] ? it.e : "matte"; if (!c.length) c.push(blank().c[0]); return { x, f: textured(e) ? "sniglet" : D.LETTER_FONTS[it.f] ? it.f : "sniglet", z: TALL[it.z] ? it.z : "M", e, c: x ? [...x].map((_, i) => c[i] || c[c.length > 1 ? i % c.length : 0]) : [c[0]], ...(e === "donut" ? { s: sprinkles(it).slice(0, 2).map((n, i) => known(n) ? n : D.DONUT_SPRINKLES[i]) } : {}) }; };
  return { base: null, storeKey: "rt3d-v2-letters", view: { yaw: 0.22, pitch: 0.08 }, spin: 1, sizes: ["S", "M", "L"], sizeMm: TALL, maxItems: 6, textMax: 16,
    init: async () => { colours = (await Shapes.readData()).colours; sizes = await (await fetch("letters/letters.json")).json(); const l = document.createElement("link"); l.rel = "stylesheet"; l.href = D.fontCss(Object.values(D.LETTER_WEB)); document.head.append(l); },
    colours: () => colours, blank, starter: () => tidy({ x: "HUGO", f: "sniglet", z: "M", e: "matte", c: ["Sage", "Mustard", "Terracotta", "Dusty Blue"].map((n, i) => known(n) ? n : pick(["Green", "Yellow", "Orange", "Blue"][i])) }), another: w => ({ ...copy(w), x: "", c: [w.c[0]] }), tidy,
    encode: (n, w) => D.encodeLetters({ n, w }), decode: async s => { const d = await D.decodeLetters(s); return { n: d.n, items: d.w.slice(0, 6).map(tidy) }; },
    build, poseOf, line, fieldOf: () => "x", setText: (w, f, v) => setWord(w, v), missing: w => w.x ? null : { field: "x", label: "Name" }, aim, land, add, drop, nudgeBy, trayItems: () => colours.map(([n, h]) => ({ e: n, name: n, img: Shapes.svg(`<circle cx="36" cy="36" r="29" fill="${h}" stroke="${Shapes.darker(h, 0.8)}" stroke-width="2"/>`) })), tools,
    usePanel: w => { cur = w; return [finishPanel(), fontPanel(w), sizePanel(w)]; }, useName: w => D.LETTER_FINISHES[w.e], sizeWords: w => `${NAMES[w.z]}, ${TALL[w.z] / 10} cm tall`, nameFor: (w, id) => `The letter ${w.x[idx(id)] || ""}`.trim(),
    priceOf, sku, money: Shapes.money, describe: w => [D.LETTER_FONTS[w.f], `${TALL[w.z] / 10} cm tall`, D.LETTER_FINISHES[w.e].toLowerCase(), [...new Set(w.c)].join(", ")].join(", "), label: w => w.x || "New name",
    words: { another: "+ Another name", added: "Another name, in the same style. Type it in", gone: "Name removed", add: n => `Colour it ${n.toLowerCase()}`, shy: "Drop it on another letter to swap them", type: "The name on the wall" } };
})();
