// Bead garland 3D view (2026-12-01): the garland hanging between two hooks in a real rope sag (a catenary), drawn with
// WebGL. Each bead mesh is sent to the graphics card once and drawn wherever it sits, so beads can slide along the rope:
// typing a letter threads a new bead on from the right, and "Thread it" replays the whole garland bead by bead.
// Built from towelhooks\hook3d.js (same lighting); scene in mm: X right, Y up, Z toward the viewer.
"use strict";

const Bead3D = (() => {
  const VS = `attribute vec3 aPos; attribute vec3 aNor; uniform mat4 uVP; uniform mat4 uM; varying vec3 vN; varying vec3 vP;
    void main(){ vec4 w = uM * vec4(aPos, 1.0); vN = mat3(uM) * aNor; vP = w.xyz; gl_Position = uVP * w; }`;
  const FS = `precision mediump float; varying vec3 vN; varying vec3 vP; uniform vec3 uColor; uniform vec3 uEye; uniform float uGloss; uniform float uGlow;
    void main(){
      vec3 n = normalize(vN), v = normalize(uEye - vP);
      if (dot(n, v) < 0.0) n = -n;
      vec3 L1 = normalize(vec3(-0.45, 0.7, 0.75)), L2 = normalize(vec3(0.7, -0.2, 0.5));
      float d = 0.36 + 0.55 * max(dot(n, L1), 0.0) + 0.2 * max(dot(n, L2), 0.0);
      float s = pow(max(dot(n, normalize(L1 + v)), 0.0), 36.0) * uGloss;
      float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0) * 0.12;
      gl_FragColor = vec4(uColor * d + vec3(s + rim) + vec3(uGlow), 1.0);
    }`;
  const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; };
  function lookAt(e, c, up) {
    let z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]]; const zl = Math.hypot(...z); z = z.map(q => q / zl);
    let x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]]; const xl = Math.hypot(...x); x = x.map(q => q / xl);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1];
  }
  const mul = (a, b) => { const o = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };
  // place: move to (x, y, z), turn by `ang` round Z (along the rope), `spin` round X (round the rope), scale k
  function place(x, y, z, ang, spin = 0, k = 1) {
    const c = Math.cos(ang), s = Math.sin(ang), cs = Math.cos(spin), ss = Math.sin(spin);
    // Rz * Rx, column-major
    return [c * k, s * k, 0, 0, -s * cs * k, c * cs * k, ss * k, 0, s * ss * k, -c * ss * k, cs * k, 0, x, y, z, 1];
  }
  const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

  // triangles with their own normals: smooth (averaged at shared corners) or flat
  function soup(m, smooth) {
    const V = m.verts, T = m.tris, n = T.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    let vn = null;
    if (smooth) {
      vn = new Float32Array(V.length);
      for (let t = 0; t < n; t += 3) {
        const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3;
        const ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], wx = V[c] - V[a], wy = V[c + 1] - V[a + 1], wz = V[c + 2] - V[a + 2];
        const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
        for (const v of [a, b, c]) { vn[v] += nx; vn[v + 1] += ny; vn[v + 2] += nz; }
      }
    }
    for (let t = 0; t < n; t += 3) {
      const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3;
      const ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], wx = V[c] - V[a], wy = V[c + 1] - V[a + 1], wz = V[c + 2] - V[a + 2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz) || 1;
      [a, b, c].forEach((v, k) => {
        const o = (t + k) * 3; pos[o] = V[v]; pos[o + 1] = V[v + 1]; pos[o + 2] = V[v + 2];
        if (smooth) { const L = Math.hypot(vn[v], vn[v + 1], vn[v + 2]) || 1; nor[o] = vn[v] / L; nor[o + 1] = vn[v + 1] / L; nor[o + 2] = vn[v + 2] / L; }
        else { nor[o] = nx / l; nor[o + 1] = ny / l; nor[o + 2] = nz / l; }
      });
    }
    return { pos, nor, count: n };
  }

  // ---------------- the rope's shape ----------------
  // A catenary between hooks at (±X, 0) with arc length L between them: y = a cosh(x/a) - a cosh(X/a).
  // s runs from 0 at the left hook to L at the right; past the ends it carries on straight.
  function catenary(L, sag = 0.1) {
    const X = L / 2 * (1 - sag);
    let lo = X / 20, hi = X * 50;                                   // a sinh(X/a) = L/2, solved for a
    for (let i = 0; i < 80; i++) { const a = (lo + hi) / 2; if (a * Math.sinh(X / a) > L / 2) lo = a; else hi = a; }
    const a = (lo + hi) / 2, top = a * Math.cosh(X / a);
    const at = s => {
      const sc = Math.max(-L / 2, Math.min(L / 2, s - L / 2)), x = a * Math.asinh(sc / a), ang = Math.atan(sc / a);
      let px = x, py = a * Math.cosh(x / a) - top;
      const over = s - L / 2 - sc;                                  // past an end: straight on along the end's slope
      if (over) { px += over * Math.cos(ang); py += over * Math.sin(ang); }
      return { x: px, y: py, ang };
    };
    return { L, X, a, at, low: a - top };
  }

  // a twisted three-strand rope along points [{ x, y, ang }]
  function ropeMesh(pts, r, seg = 10) {
    const verts = [], tris = [], n = pts.length;
    let len = 0;
    pts.forEach((p, i) => {
      if (i) len += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y);
      const nx = -Math.sin(p.ang), ny = Math.cos(p.ang);          // the side direction in the picture plane
      for (let k = 0; k < seg; k++) {
        const a = k / seg * Math.PI * 2, rr = r * (1 + 0.13 * Math.cos(3 * a - len * 0.42));
        verts.push(p.x + nx * Math.cos(a) * rr, p.y + ny * Math.cos(a) * rr, Math.sin(a) * rr);
      }
    });
    for (let i = 0; i + 1 < n; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg, c = a + seg, d = b + seg; tris.push(a, c, d, a, d, b); }
    return { verts, tris };
  }
  // a little round thing (a knot, a peg's head): a squashed sphere
  function blob(rx, ry, rz, seg = 14) {
    const verts = [], tris = [];
    for (let i = 0; i <= seg; i++) { const v = i / seg * Math.PI; for (let k = 0; k < seg; k++) { const u = k / seg * Math.PI * 2; verts.push(rx * Math.sin(v) * Math.cos(u), ry * Math.cos(v), rz * Math.sin(v) * Math.sin(u)); } }
    for (let i = 0; i < seg; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg; tris.push(a, b, b + seg, a, b + seg, a + seg); }
    return { verts, tris };
  }
  // a tassel: strands hanging from a wrapped neck, splaying out a little
  function tassel(len, r) {
    const verts = [], tris = [], strands = 22;
    const add = m => { const b = verts.length / 3; verts.push(...m.verts); for (const t of m.tris) tris.push(t + b); };
    add(blob(r * 1.5, r * 1.3, r * 1.5));
    const neck = []; for (let i = 0; i <= 6; i++) neck.push({ x: 0, y: -r * 1.2 - i * len * 0.03, ang: -Math.PI / 2 });
    add(ropeMesh(neck, r * 1.25, 12));
    for (let k = 0; k < strands; k++) {
      const a = k / strands * Math.PI * 2, spread = r * (0.7 + 0.5 * ((k * 7) % 5) / 5), pts = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8, y = -r * 1.2 - t * len * (0.92 + 0.08 * ((k * 3) % 4) / 4); pts.push({ x: Math.cos(a) * spread * (0.4 + t), y, z: Math.sin(a) * spread * (0.4 + t), ang: -Math.PI / 2 }); }
      // ropeMesh works in the XY plane: build each strand there and push it out to its z
      const s = ropeMesh(pts, r * 0.22, 5);
      for (let i = 0; i < s.verts.length; i += 3) s.verts[i + 2] += pts[Math.min(8, Math.floor(i / 3 / 5))].z;
      add(s);
    }
    return { verts, tris };
  }
  function torus(R, r, seg = 28, sides = 8) {
    const verts = [], tris = [];
    for (let i = 0; i < seg; i++) { const u = i / seg * Math.PI * 2; for (let k = 0; k < sides; k++) { const v = k / sides * Math.PI * 2; verts.push((R + r * Math.cos(v)) * Math.cos(u), (R + r * Math.cos(v)) * Math.sin(u), r * Math.sin(v)); } }
    for (let i = 0; i < seg; i++) for (let k = 0; k < sides; k++) { const a = i * sides + k, b = i * sides + (k + 1) % sides, c = ((i + 1) % seg) * sides + k, d = ((i + 1) % seg) * sides + (k + 1) % sides; tris.push(a, c, d, a, d, b); }
    return { verts, tris };
  }

  function create(canvas) {
    const gl = canvas.getContext("webgl", { antialias: true, alpha: true, preserveDrawingBuffer: true });
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    const A = { pos: gl.getAttribLocation(prog, "aPos"), nor: gl.getAttribLocation(prog, "aNor") };
    const U = {}; ["uVP", "uM", "uColor", "uEye", "uGloss", "uGlow"].forEach(k => U[k] = gl.getUniformLocation(prog, k));
    const HOME = { yaw: -0.22, pitch: 0.1 };
    const st = { yaw: HOME.yaw, pitch: HOME.pitch, zoom: 1, fit: 600, target: [0, -60, 0], beads: [], fixed: [], pick: -1, anim: null, raf: 0, onPick: null };
    const gpu = new WeakMap();                                      // mesh -> its buffers
    const fixedBufs = [];
    const buf = arr => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); return b; };
    function upload(mesh, smooth) {
      let g = gpu.get(mesh);
      if (!g) { const s = soup(mesh, smooth); g = { pos: buf(s.pos), nor: buf(s.nor), count: s.count }; gpu.set(mesh, g); }
      return g;
    }

    let curve = null;
    // scene: { beads: [{ parts: [{ mesh, color, gloss, smooth }], at (mm along the beads), len, spin }], run, ropeColor,
    //   ends: "loop" | "untied", loop (the printed loop's meshes), ropeR, tail (rope between a hook and the first bead), animate: "new" | "all" | false }
    function set(scene) {
      if (st.flatView) { st.yaw = HOME.yaw; st.pitch = HOME.pitch; st.zoom = 1; }
      st.flatView = false;
      const tail = scene.tail ?? 120, L = scene.run + 2 * tail;
      curve = catenary(L, scene.sag ?? 0.1);
      for (const f of fixedBufs) { gl.deleteBuffer(f.pos); gl.deleteBuffer(f.nor); }
      fixedBufs.length = 0; st.fixed = [];
      const rc = hexRgb(scene.ropeColor || "#e6d9bd"), r = scene.ropeR || 4.5;
      const fixed = (mesh, color, gloss, smooth = true) => { const s = soup(mesh, smooth), g = { pos: buf(s.pos), nor: buf(s.nor), count: s.count }; fixedBufs.push(g); st.fixed.push({ g, color, gloss, m: place(0, 0, 0, 0) }); };
      // the ends (2026-12-01): printed hanging loops (scene.loop: { stem, ring, reach, ri, color } from Beads.hangLoop),
      // their stems on the rope's ends and their rings round the pegs; or untied, the rope over each peg and hanging loose
      const loop = scene.ends === "loop" && scene.loop ? scene.loop : null, trim = loop ? loop.reach : 0;
      const pts = []; for (let i = 0; i <= 260; i++) pts.push(curve.at(trim + i / 260 * (L - 2 * trim)));
      fixed(ropeMesh(pts, r), rc, 0.08);
      const pegC = hexRgb("#9aa0a8");
      for (const side of [-1, 1]) {
        const hx = side * curve.X, pegAt = (x, y) => { const peg = blob(r * 1.4, r * 1.4, r * 4); peg.verts = peg.verts.map((v, i) => i % 3 === 0 ? v + x : i % 3 === 1 ? v + y : v - r * 0.5); fixed(peg, pegC, 0.5); };
        if (loop) {
          const q = curve.at(side < 0 ? trim : L - trim), dx = hx - q.x, dy = -q.y, l = Math.hypot(dx, dy) || 1, c = dx / l, s = dy / l;
          const onEnd = m => ({ verts: m.verts.map((v, i, a) => { const k = i % 3; if (k === 2) return v; const x = a[i - k], y = a[i - k + 1]; return k === 0 ? q.x + x * c - y * s : q.y + x * s + y * c; }), tris: m.tris });
          const lc = hexRgb(loop.color || scene.ropeColor || "#e6d9bd");
          fixed(onEnd(loop.stem), lc, 0.3); fixed(onEnd(loop.ring), lc, 0.3);
          pegAt(q.x + c * loop.reach, q.y + s * loop.reach + loop.ri - r * 1.5);
        } else {
          const R = r * 1.6, drop = [];
          pegAt(hx, R);
          for (let i = 0; i <= 18; i++) { const a = -Math.PI / 2 - side * i / 18 * Math.PI * 1.5; drop.push({ x: hx + R * Math.cos(a), y: R + R * Math.sin(a) }); }
          const ex = drop[drop.length - 1].x; for (let i = 1; i <= 8; i++) drop.push({ x: ex, y: R - i * 12 });
          drop.forEach((p, i) => { const o = drop[Math.min(i + 1, drop.length - 1)], b = drop[Math.max(i - 1, 0)]; p.ang = Math.atan2(o.y - b.y, o.x - b.x); });
          fixed(ropeMesh(drop, r), rc, 0.08);
        }
      }
      // beads: from the old places (if any) to the new ones
      const old = st.beads;
      st.beads = scene.beads.map((b, i) => ({
        ...b, g: b.parts.map(p => ({ g: upload(p.mesh, p.smooth !== false), color: hexRgb(p.color), gloss: p.gloss ?? 0.3 })),
        s: tail + b.at, from: old[i] ? old[i].cur : null, cur: tail + b.at,
      }));
      const tf = Math.max(curve.X * 1.86 + r * 10, 200);
      st.fit = tf; st.target = [0, curve.low * 0.55 - (scene.ends === "tassel" ? 30 : 0), 0];
      if (st.pick >= st.beads.length) st.pick = -1;
      if (scene.animate === "all") thread(); else if (scene.animate === "new") slide(old.length); else { st.anim = null; draw(); }
    }
    // "As it prints" (Bead Studio): parts laid on a plate, in print coordinates (x, y on the bed, z up), no rope.
    // items: [{ parts: [{ mesh, color, gloss, smooth }], x, y }], bed: [w, h] (mm)
    function setFlat(items, bed) {
      curve = null; st.anim = null;
      for (const f of fixedBufs) { gl.deleteBuffer(f.pos); gl.deleteBuffer(f.nor); }
      fixedBufs.length = 0; st.fixed = [];
      // the bed: a thin grey slab (print z = up becomes the view's Y; print y goes away from the viewer)
      const [bw, bh] = bed, slab = { verts: [], tris: [] };
      for (const [x, y] of [[0, 0], [bw, 0], [bw, bh], [0, bh]]) slab.verts.push(x, -1.2, -y);
      for (const [x, y] of [[0, 0], [bw, 0], [bw, bh], [0, bh]]) slab.verts.push(x, 0, -y);
      slab.tris.push(4, 5, 6, 4, 6, 7, 0, 2, 1, 0, 3, 2, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7);
      const s = soup(slab, false), g = { pos: buf(s.pos), nor: buf(s.nor), count: s.count }; fixedBufs.push(g);
      st.fixed.push({ g, color: hexRgb("#5d6570"), gloss: 0.05, m: place(0, 0, 0, 0) });
      st.beads = items.map(it => ({ flat: true, x: it.x, y: it.y, len: 0, g: it.parts.map(p => ({ g: upload(p.mesh, p.smooth !== false), color: hexRgb(p.color), gloss: p.gloss ?? 0.3 })) }));
      if (!st.flatView) { st.yaw = 0.25; st.pitch = 0.95; st.zoom = 1; }              // looking down on the plate
      st.fit = Math.max(bw, bh) * 0.75; st.target = [bw / 2, 0, -bh / 2]; st.flatView = true;
      draw();
    }
    // beads already on the rope glide to their new places; new ones come on from the right, one after another
    function slide(firstNew) {
      const t0 = performance.now(), L = curve.L, items = st.beads.map((b, i) => {
        if (i < firstNew && b.from !== null) return { b, from: b.from, delay: 0, dur: 260 };
        const k = i - firstNew;
        return { b, from: L + 160 + b.len, delay: Math.max(0, k) * 110, dur: 520 };
      });
      st.anim = { t0, items }; tick();
    }
    // "Thread it": every bead comes on from the right, in order, like threading them by hand
    function thread() {
      const v = Math.max(0.45, curve.L / 2600);                      // mm per ms: about 3 s for any length
      const L = curve.L, t0 = performance.now();
      let lead = 0;
      const items = st.beads.map(b => { const from = L + 160 + b.len, it = { b, from, delay: lead, dur: (from - b.s) / v }; lead += (b.len + 6) / v; return it; });
      st.anim = { t0, items, threading: true }; tick();
    }
    const easeOut = t => 1 - Math.pow(1 - t, 3);
    const settle = t => { if (t < 0.82) return easeOut(t / 0.82) * 1.012; const q = (t - 0.82) / 0.18; return 1.012 - 0.012 * Math.sin(q * Math.PI / 2); };
    function tick() {
      cancelAnimationFrame(st.raf);
      st.raf = requestAnimationFrame(now => {
        const a = st.anim; if (!a) return;
        let busy = false;
        for (const it of a.items) {
          const t = Math.min(1, Math.max(0, (now - a.t0 - it.delay) / it.dur));
          if (t < 1) busy = true;
          const e = a.threading ? (t < 1 ? t : 1) : settle(t);
          it.b.cur = it.from + (it.b.s - it.from) * (t >= 1 ? 1 : e);
          it.b.hide = now - a.t0 < it.delay && it.from > curve.L;
        }
        draw();
        if (busy) tick(); else { st.anim = null; for (const b of st.beads) { b.cur = b.s; b.hide = false; } draw(); }
      });
    }

    function draw() {
      const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (!curve && !st.flatView) return;
      const asp = w / h, fov = 0.5, dist = st.fit * 0.56 / Math.tan(fov / 2) / Math.min(asp, 2.2) * st.zoom;
      const t = st.target, e = [t[0] + dist * Math.cos(st.pitch) * Math.sin(st.yaw), t[1] + dist * Math.sin(st.pitch), t[2] + dist * Math.cos(st.pitch) * Math.cos(st.yaw)];
      st.vp = mul(persp(fov, asp, dist * 0.05, dist * 6), lookAt(e, t, [0, 1, 0]));
      gl.uniformMatrix4fv(U.uVP, false, new Float32Array(st.vp));
      gl.uniform3fv(U.uEye, e);
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      const one = (g, color, gloss, m, glow = 0) => {
        gl.uniformMatrix4fv(U.uM, false, new Float32Array(m)); gl.uniform3fv(U.uColor, color); gl.uniform1f(U.uGloss, gloss); gl.uniform1f(U.uGlow, glow);
        gl.bindBuffer(gl.ARRAY_BUFFER, g.pos); gl.enableVertexAttribArray(A.pos); gl.vertexAttribPointer(A.pos, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, g.nor); gl.enableVertexAttribArray(A.nor); gl.vertexAttribPointer(A.nor, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, g.count);
      };
      for (const f of st.fixed) one(f.g, f.color, f.gloss, f.m);
      st.beads.forEach((b, i) => {
        if (b.hide) return;
        if (b.flat) {                                                // print (x, y, z) -> view (x, z, -y)
          const m = [1, 0, 0, 0, 0, 0, -1, 0, 0, 1, 0, 0, b.x, 0, -b.y, 1];
          for (const part of b.g) one(part.g, part.color, part.gloss, m);
          return;
        }
        const p = curve.at(b.cur), on = i === st.pick, k = on ? 1.07 : 1;
        b.m = place(p.x, p.y, on ? 8 : 0, p.ang, b.spin || 0, k);
        for (const part of b.g) one(part.g, part.color, part.gloss, b.m, on ? 0.06 : 0);
      });
    }

    // drag to turn, wheel or two fingers to zoom, tap a bead to pick it
    const pts = new Map(); let pinch = 0, moved = 0;
    canvas.addEventListener("pointerdown", e => { pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", e => {
      if (!pts.has(e.pointerId)) return;
      const [x, y] = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      moved += Math.abs(e.clientX - x) + Math.abs(e.clientY - y);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) st.zoom = Math.min(2.5, Math.max(0.3, st.zoom * pinch / d)); pinch = d; }
      else { st.yaw = Math.min(1.3, Math.max(-1.3, st.yaw - (e.clientX - x) * 0.008)); st.pitch = Math.min(1.1, Math.max(-0.6, st.pitch + (e.clientY - y) * 0.006)); }
      draw();
    });
    const up = e => {
      const was = pts.has(e.pointerId); pts.delete(e.pointerId); pinch = 0;
      if (was && moved < 6 && e.type === "pointerup" && st.onPick) st.onPick(pickAt(e));
    };
    canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", e => { e.preventDefault(); st.zoom = Math.min(2.5, Math.max(0.3, st.zoom * (1 + Math.sign(e.deltaY) * 0.1))); draw(); }, { passive: false });
    // the bead nearest the tap, on screen (by its middle and size)
    function pickAt(e) {
      if (!st.vp) return -1;
      const r = canvas.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * 2 - 1, my = 1 - (e.clientY - r.top) / r.height * 2;
      let best = -1, bd = Infinity;
      st.beads.forEach((b, i) => {
        if (!b.m) return;
        const p = [b.m[12], b.m[13], b.m[14], 1], v = st.vp;
        const cx = v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12], cy = v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13], cw = v[3] * p[0] + v[7] * p[1] + v[11] * p[2] + v[15];
        const sx = cx / cw, sy = cy / cw, rad = (b.len / 2) / cw * v[0] * 1.15, d = Math.hypot(sx - mx, (sy - my) * r.height / r.width);
        if (d < rad && d < bd) { bd = d; best = i; }
      });
      return best;
    }
    new ResizeObserver(() => draw()).observe(canvas);
    return {
      set, setFlat, draw, thread: () => { if (curve) thread(); },
      pick(i) { st.pick = i; draw(); },
      onPick(fn) { st.onPick = fn; },
      view(name) { if (name === "front") { st.yaw = 0; st.pitch = 0; } else if (name === "side") { st.yaw = -0.9; st.pitch = 0.2; } else { st.yaw = HOME.yaw; st.pitch = HOME.pitch; } st.zoom = 1; draw(); },
      snapshot: () => canvas.toDataURL("image/png"),
    };
  }
  return { create, catenary };
})();
