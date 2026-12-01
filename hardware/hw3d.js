// A small 3D view for the made-to-size hardware (2026-11-22): solid parts in their own colours, plus see-through parts
// (the panel it goes in). Drag to turn, wheel or pinch to zoom. Meshes come from hardware.js (mm, face on z = 0, going
// +z into the wall); the camera looks at the face. The camera keeps a fixed distance for a given "fit" size, so a
// small part looks small next to a big one when the designer passes the same fit (true scale, lesson 2026-11-17).
"use strict";

const HW3D = (() => {
  const VS = `attribute vec3 aPos; attribute vec3 aNor; uniform mat4 uMVP; varying vec3 vN; varying vec3 vP;
    void main(){ vN = aNor; vP = aPos; gl_Position = uMVP * vec4(aPos, 1.0); }`;
  const FS = `precision mediump float; varying vec3 vN; varying vec3 vP; uniform vec3 uColor; uniform vec3 uEye; uniform float uAlpha; uniform float uGloss;
    void main(){
      vec3 n = normalize(vN), v = normalize(uEye - vP);
      if (dot(n, v) < 0.0) n = -n;
      vec3 L1 = normalize(vec3(-0.45, 0.7, 0.75)), L2 = normalize(vec3(0.7, -0.2, 0.5));
      float d = 0.34 + 0.56 * max(dot(n, L1), 0.0) + 0.2 * max(dot(n, L2), 0.0);
      float s = pow(max(dot(n, normalize(L1 + v)), 0.0), 40.0) * uGloss;
      float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0) * 0.12;
      gl_FragColor = vec4(uColor * d + vec3(s + rim), uAlpha);
    }`;
  const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; };
  function lookAt(e, c, up) {
    let z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]]; const zl = Math.hypot(...z); z = z.map(q => q / zl);
    let x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]]; const xl = Math.hypot(...x); x = x.map(q => q / xl);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1];
  }
  const mul = (a, b) => { const o = new Array(16).fill(0); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };
  // flat triangles, shown with the face toward the camera: (x, y, z) -> (x, y, -z), so the part goes away from it
  function soup(m) {
    const n = m.tris.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), V = m.verts;
    for (let t = 0; t < n; t += 3) {
      const a = m.tris[t] * 3, b = m.tris[t + 1] * 3, c = m.tris[t + 2] * 3;
      const ux = V[b] - V[a], uy = V[b + 1] - V[a + 1], uz = V[b + 2] - V[a + 2], wx = V[c] - V[a], wy = V[c + 1] - V[a + 1], wz = V[c + 2] - V[a + 2];
      let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx; const l = Math.hypot(nx, ny, nz) || 1;
      [a, b, c].forEach((v, k) => { const o = (t + k) * 3; pos[o] = V[v]; pos[o + 1] = V[v + 1]; pos[o + 2] = -V[v + 2]; nor[o] = nx / l; nor[o + 1] = ny / l; nor[o + 2] = -nz / l; });
    }
    return { pos, nor, count: n };
  }
  const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

  function create(canvas) {
    const gl = canvas.getContext("webgl", { antialias: true, alpha: true, preserveDrawingBuffer: true });
    if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    const A = { pos: gl.getAttribLocation(prog, "aPos"), nor: gl.getAttribLocation(prog, "aNor") };
    const U = {}; ["uMVP", "uColor", "uEye", "uAlpha", "uGloss"].forEach(k => U[k] = gl.getUniformLocation(prog, k));
    const st = { yaw: -0.5, pitch: 0.42, zoom: 1, fit: 100, target: [0, 0, 0], items: [] };
    const HOME = { yaw: -0.5, pitch: 0.42 };
    const free = () => { for (const it of st.items) { gl.deleteBuffer(it.pos); gl.deleteBuffer(it.nor); } st.items = []; };
    const buf = arr => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); return b; };

    // parts: [{ mesh, color: "#rrggbb", alpha (1 solid), gloss }], fit: the size (mm) the view is framed for,
    // centre: [x, y, z] of what to look at (model coordinates)
    function set(parts, fit, centre) {
      free();
      for (const p of parts) { if (!p || !p.mesh) continue; const s = soup(p.mesh); st.items.push({ pos: buf(s.pos), nor: buf(s.nor), count: s.count, color: hexRgb(p.color), alpha: p.alpha ?? 1, gloss: p.gloss ?? 0.35 }); }
      st.items.sort((a, b) => (b.alpha === 1) - (a.alpha === 1));       // solids first, see-through last
      if (fit) st.fit = fit;
      if (centre) st.target = [centre[0], centre[1], -centre[2]];
      draw();
    }
    function draw() {
      const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (!st.items.length) return;
      const asp = w / h, fov = 0.6, dist = st.fit * 0.62 / Math.tan(fov / 2) * Math.max(1, 1.1 / asp) * st.zoom;
      const t = st.target, e = [t[0] + dist * Math.cos(st.pitch) * Math.sin(st.yaw), t[1] + dist * Math.sin(st.pitch), t[2] + dist * Math.cos(st.pitch) * Math.cos(st.yaw)];
      gl.uniformMatrix4fv(U.uMVP, false, new Float32Array(mul(persp(fov, asp, dist * 0.05, dist * 6), lookAt(e, t, [0, 1, 0]))));
      gl.uniform3fv(U.uEye, e);
      gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      for (const it of st.items) {
        const see = it.alpha < 1;
        if (see) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); } else { gl.disable(gl.BLEND); gl.depthMask(true); }
        gl.uniform3fv(U.uColor, it.color); gl.uniform1f(U.uAlpha, it.alpha); gl.uniform1f(U.uGloss, it.gloss);
        gl.bindBuffer(gl.ARRAY_BUFFER, it.pos); gl.enableVertexAttribArray(A.pos); gl.vertexAttribPointer(A.pos, 3, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, it.nor); gl.enableVertexAttribArray(A.nor); gl.vertexAttribPointer(A.nor, 3, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, it.count);
      }
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    // drag to turn, wheel or two fingers to zoom
    const pts = new Map(); let pinch = 0;
    canvas.addEventListener("pointerdown", e => { pts.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener("pointermove", e => {
      if (!pts.has(e.pointerId)) return;
      const [x, y] = pts.get(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) st.zoom = Math.min(2.5, Math.max(0.35, st.zoom * pinch / d)); pinch = d; }
      else { st.yaw -= (e.clientX - x) * 0.009; st.pitch = Math.min(1.5, Math.max(-1.5, st.pitch + (e.clientY - y) * 0.007)); }
      draw();
    });
    const up = e => { pts.delete(e.pointerId); pinch = 0; };
    canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("wheel", e => { e.preventDefault(); st.zoom = Math.min(2.5, Math.max(0.35, st.zoom * (1 + Math.sign(e.deltaY) * 0.1))); draw(); }, { passive: false });
    new ResizeObserver(() => draw()).observe(canvas);
    return {
      set, draw,
      view(name) {
        if (name === "front") { st.yaw = 0; st.pitch = 0; } else if (name === "back") { st.yaw = Math.PI - 0.5; st.pitch = 0.35; } else { st.yaw = HOME.yaw; st.pitch = HOME.pitch; }
        st.zoom = 1; draw();
      },
    };
  }
  return { create };
})();
