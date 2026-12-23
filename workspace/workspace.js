// Made by shopify-theme/gen-v2.mjs from customiser-v2: edit the files there, not this one.
// ---- workspace.js ----
// RT3D workspace (customiser v2, 2026-12-11): picking parts up, moving, sizing, turning, typing on the product, the small
// toolbar (a sheet on phones), the tray, undo, and finding a spot that prints. Works for any product that has a product.js
// like initials/product.js; nothing in here knows what's being made.
"use strict";

(() => {
  const $ = s => document.querySelector(s);
  // what a product may leave out. base: the part everything else belongs to. settles: "glue" (parts must sit on the base and
  // not touch), "apart" (they only mustn't touch), or nothing (they go back to their own places by themselves)
  const P = { base: "base", view: { yaw: 0.38, pitch: 0.12 }, spin: 1.3, tilt: [-45, 45], settles: "", fieldOf: () => null, partOf: () => null, text: (t, f) => t[f], setText: (t, f, v) => { t[f] = v; }, trim: () => { }, missing: () => null, has: (t, id) => !!P.poseOf(t, id), snapTo: (t, id, q) => ({ pose: q }), place: (t, id, q) => q,
    soften: () => "", canAdd: () => "", homes: () => ({}), goHome: () => false, check: async () => [], trayItems: () => [], useName: () => "", textMax: 30, maxItems: 10, total: list => list.reduce((s, t) => s + P.priceOf(t), 0), ...Product };
  const BASE = P.base, WORDS = { onto: "onto the letter", back: "There wasn't room there, so it went back", add: n => `Add a ${n.toLowerCase()} charm`, hopped: "The charms hopped over to make room", room: "The charms will make room", another: "+ Another", added: "Another one, in the same style", drop: "Remove this one", gone: "Removed", shy: "It keeps itself in the middle", low: "Any lower and it wouldn't stand flat", type: "The name", full: "There's no room for that one", ...P.words };
  const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === "class") e.className = v; else if (k === "html") e.innerHTML = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? "" : v); } for (const c of kids.flat(3)) if (c !== null && c !== undefined && c !== false) e.append(c); return e; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), D2R = Math.PI / 180, copyOf = x => JSON.parse(JSON.stringify(x));
  const phone = () => innerWidth < 760, fine = () => matchMedia("(hover: hover) and (pointer: fine)").matches;
  const canvas = $("#stage"), over = $("#over"), pen = over.getContext("2d"), tools = $("#tools"), bar = $("#toolbar"), panel = $("#panel"), tray = $("#tray"), ghost = $("#ghost"), caret = $("#caret"), badge = $("#badge"), hSize = $("#hSize"), hTurn = $("#hTurn");

  let carry = null, flowed = false;
  let items = [], cur = 0, orderName = "", sel = null, field = null, open = null, trial = null, built = null, at = {}, hover = null, drag = null, guides = [], zoom = 1, warn = "";
  const now = () => items[cur], shown = () => trial || now(), part = id => built && built.parts.find(p => p.id === id), movable = p => p && !p.fixed;

  const stage = Stage.create(canvas, { onFrame: frame, onResize: () => fit(true), onStep: dt => { if (!drag || drag.kind !== "move") return false; const s = stage.parts.get(drag.id); if (!s) return false; if (built.wrap && Math.abs(stage.cam.yaw.to - stage.cam.yaw.v) > 0.002) moveTo(...drag.last); s.lx.to *= Math.exp(-dt * 7); s.ly.to *= Math.exp(-dt * 7); return Math.abs(s.lx.to) + Math.abs(s.ly.to) > 0.004; } });
  if (!stage) { $("#nogl").hidden = false; return; }

  // ---- remembering: every change goes through change(), so undo always has the step before it ----
  const hist = [], fut = []; let group = null;
  const snap = () => JSON.stringify({ items, cur });
  const homes = t => t ? P.homes(t) : {};
  function remember(before, tag) {
    const t = Date.now(), same = tag && group && group.tag === tag && (t - group.t < 1500 || (field && tag === "type"));
    if (same) group.t = t; else { hist.push(before); if (hist.length > 120) hist.shift(); group = { tag, t, home: homes(JSON.parse(before).items[cur]) }; }
    fut.length = 0; save();
  }
  // geo: the shape or size changed, so other parts may need to make room. tag: quick changes of one kind are one undo step
  function change(fn, { geo, tag, mover, quiet } = {}) {
    const before = snap(); trial = null; fn(now());
    const said = geo ? P.soften(now()) : ""; if (snap() === before) { refresh(); return; }
    remember(before, tag); if (said) nudge(said); for (const id in at) at[id] = P.poseOf(now(), id) || at[id];
    refresh({ settle: !!geo, mover, home: group.home }); if (!quiet) dress();
  }
  function step(from, to) { if (!from.length) return; stopTyping(); to.push(snap()); const s = JSON.parse(from.pop()); items = s.items; cur = s.cur; group = null; trial = null; if (sel && sel !== BASE && !P.has(now(), sel)) sel = null; if (!sel) open = null; save(); refresh(); dress(true); }
  const undo = () => step(hist, fut), redo = () => step(fut, hist);
  const save = () => { try { localStorage.setItem(P.storeKey, JSON.stringify({ items, cur, orderName })); } catch { } };

  // ---- shapes: built off to the side, then swapped in; a newer change replaces one still waiting ----
  let want = null, running = false; const leaving = new Map();
  function refresh(o = {}) { want = { ...o, settle: o.settle || (want && want.settle), home: o.home || (want && want.home), then: [...((want && want.then) || []), ...(o.then ? [o.then] : [])] }; if (!running) run(); }
  async function run() {
    running = true;
    while (want) { const o = want; want = null; try { const t = shown(), b = await P.build(t); apply(b, t, o); } catch (e) { console.error(e); } for (const f of o.then || []) f(); }
    running = false;
  }
  let groundKey = "";
  function apply(b, t, o) {
    const old = built; built = b; const ids = new Set(b.parts.map(p => p.id)); stage.setShape({ wrap: b.wrap, lean: b.lean }); if (old) flow(old, b);
    for (const [id] of stage.parts) if (!ids.has(id) && !leaving.has(id)) { stage.pose(id, { s: 0.15, lift: unit() * 0.35 }); leaving.set(id, setTimeout(() => { leaving.delete(id); stage.remove(id); }, stage.calm ? 0 : 190)); }
    for (const p of b.parts) {
      if (leaving.has(p.id)) { clearTimeout(leaving.get(p.id)); leaving.delete(p.id); stage.pose(p.id, { s: 1, lift: 0 }); }
      const held = drag && drag.id === p.id, was = old && old.parts.find(q => q.id === p.id), s = stage.parts.get(p.id);
      if (!held || !at[p.id]) at[p.id] = { ...p.pose };
      if (b.wrap && p.round && s && !held) { const turn = b.wrap * 2 * Math.PI; at[p.id].x += Math.round((s.x.to - at[p.id].x) / turn) * turn; }   // the short way round
      // a part made again at a new size starts at the size it was, then grows or shrinks into it
      if (s && was && was.mm !== p.mm && p.mm) { const k = was.mm / p.mm; s.s.v *= k; if (held) at[p.id].s *= k; }
      const touched = lastTouch && lastTouch.id === p.id ? lastTouch.at : undefined;
      const fresh = stage.setPart(p.id, { list: p.list.map(m => ({ ...m, at: touched })), bake: p.bake, top: p.top, pose: at[p.id], round: p.round });
      if (fresh && p.kind !== "scene") { const n = stage.parts.get(p.id); n.lift.v = p.id === BASE ? 0 : unit() * (held ? 0.25 : 0.5); if (p.id === BASE) n.pop.v = 0.9; else if (!held) n.s.v = 0.55; }
      else if (was && !p.flow && was.key !== p.key && was.mm === p.mm && !trial) stage.parts.get(p.id).pop.v = field ? 0.985 : 0.94;
    }
    for (const id of Object.keys(at)) if (!ids.has(id)) delete at[id];
    const gk = JSON.stringify([b.ground, b.reach]); if (gk !== groundKey) { groundKey = gk; stage.setGround({ ...b.ground, reach: b.reach }); stage.env.z = b.wrap ? 0 : b.face / 2; }
    if (o.settle && !trial && !drag) settle(o);
    if (sel && !field && !ids.has(sel)) { sel = null; open = null; document.body.classList.remove("picked"); dress(true); }
    glow(); fit(); stage.wake(); checkSoon();
  }
  // things in a row (letters, beads) keep their own selves when one before them comes or goes: match the row's two ends
  let gone = 1;
  function flow(old, b) {
    const row = q => q.parts.filter(p => p.flow), A = row(old), B = row(b); if (flowed || A.length === B.length) { flowed = false; return; }
    let i = 0; while (i < A.length && i < B.length && A[i].key === B[i].key) i++; let j = 0; while (j < A.length - i && j < B.length - i && A[A.length - 1 - j].key === B[B.length - 1 - j].key) j++;
    const map = {}; for (let k = 1; k <= j; k++) map[A[A.length - k].id] = B[B.length - k].id; const kept = new Set(Object.values(map)); for (const p of A.slice(i, A.length - j)) if (kept.has(p.id)) map[p.id] = "gone" + gone++; moved(map);
  }
  function moved(map) { stage.rename(map); const was = at; at = {}; for (const id in was) at[map[id] || id] = was[id]; for (const id in map) if (leaving.has(id)) { clearTimeout(leaving.get(id)); leaving.delete(id); stage.remove(map[id]); } }
  const unit = () => built.unit || built.h;
  let checkTimer = 0;
  function checkSoon() { clearTimeout(checkTimer); checkTimer = setTimeout(async () => { if (drag || trial || field) return checkSoon(); try { const w = await P.check(now()), had = !!warn; warn = w[0] || ""; $("#warn").textContent = warn; $("#warn").hidden = !warn; if (had !== !!warn) fit(); } catch (e) { console.error(e); } }, 550); }

  // ---- where things may go ----
  const inMask = (m, x, y, bits) => { const i = Math.floor((x + m.cx) / m.c), j = Math.floor((m.cy - y) / m.c); return i >= 0 && j >= 0 && i < m.wide && j < m.high && bits[j * m.wide + i] === 1; };
  const toWorld = (p, q) => { const r = (q.a - p.bake.a) * D2R, c = Math.cos(r) * q.s, s = Math.sin(r) * q.s; return (x, y) => [(x - p.bake.x) * c - (y - p.bake.y) * s + q.x, (x - p.bake.x) * s + (y - p.bake.y) * c + q.y]; };
  const toPart = (p, q) => { const r = (p.bake.a - q.a) * D2R, c = Math.cos(r) / q.s, s = Math.sin(r) / q.s; return (x, y) => [(x - q.x) * c - (y - q.y) * s + p.bake.x, (x - q.x) * s + (y - q.y) * c + p.bake.y]; };
  // "" when part p would print at pose q, or why not: "off" (hardly on the letter), "low" (below its flat bottom), or the id of what it touches
  function clash(p, q, ignore) {
    if (!P.settles) return ""; const glue = P.settles === "glue", base = glue && part(BASE).mask, w = toWorld(p, q), on = glue ? p.on.pts : [], pts = p.mask.pts, floor = built.floor ?? -1e9, turn = built.wrap * 2 * Math.PI; let n = 0;
    const side = o => built.wrap ? { ...o, x: o.x + Math.round((q.x - o.x) / turn) * turn } : o;
    for (let i = 0; i < on.length; i += 2) { const [x, y] = w(on[i], on[i + 1]); if (inMask(base, x, y, base.data)) n++; }
    if (glue && n / (on.length / 2) < (p.kind === "charm" ? 0.56 : 0.4)) return "off";
    const rest = built.parts.filter(o => movable(o) && o.id !== p.id && !(ignore && ignore(o))).map(o => [o, toPart(o, side(at[o.id]))]);
    for (let i = 0; i < pts.length; i += 2) { const [x, y] = w(pts[i], pts[i + 1]); if (y < floor + 0.5) return "low"; for (const [o, f] of rest) { const [u, v] = f(x, y); if (inMask(o.mask, u, v, o.mask.fat)) return o.id; } }
    return "";
  }
  // the closest place to pose q where the part prints, trying a little smaller if it fits nowhere
  function nearest(p, q, ignore) {
    const t = now(), H = built.h, test = r => { const s = P.snapTo(t, p.id, r).pose; return clash(p, s, ignore) ? null : s; };
    for (const k of p.kind === "charm" ? [1, 0.82, 0.66] : [1]) for (let r = 0; r < H * 0.95; r += H * 0.018) { const n = r ? Math.min(36, 8 + Math.round(r / H * 60)) : 1; for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n + r, s = test({ ...q, x: q.x + Math.cos(a) * r, y: q.y + Math.sin(a) * r, s: q.s * k }); if (s) return s; } }
    return null;
  }
  // after a change of shape: the name finds the letter, and charms hop out of the way (and back, when there's room again)
  // fresh: a charm just added, so it's the one that finds a free spot
  function settle({ mover, home, fresh }) {
    if (!P.settles) return; const t = now(), hopped = []; let again = false;
    if (home) for (const p of built.parts) if (p.kind === "charm" && p.id !== mover && home[p.id] && P.goHome(t, p.id, home[p.id])) at[p.id] = P.poseOf(t, p.id);
    const order = built.parts.filter(movable).sort((a, b) => (a.kind === "charm") - (b.kind === "charm") || ((a.id === mover) - (b.id === mover)) * (fresh ? -1 : 1));
    for (const p of order) {
      const others = p.kind === "charm" ? null : o => o.kind === "charm";
      if (!clash(p, at[p.id], others)) continue;
      const q = nearest(p, at[p.id], others); if (!q) continue;
      if (Math.abs(q.s - 1) > 0.01) again = true;
      P.place(t, p.id, q); at[p.id] = q; hopped.push(p.id);
    }
    for (const p of built.parts) if (movable(p)) stage.pose(p.id, { x: at[p.id].x, y: at[p.id].y });
    for (const id of hopped) { const s = stage.parts.get(id); if (s && !stage.calm) s.lift.d += unit() * 2.2; }
    if (hopped.length) { const who = hopped.filter(id => part(id).kind === "charm" && !(fresh && id === mover)); if (who.length && (!field || !settle.said)) { nudge(who.length > 1 ? WORDS.hopped : `${P.nameFor(t, who[0])} hopped over to make room`); settle.said = !!field; } save(); }
    if (again || hopped.some(id => part(id).kind !== "charm")) refresh();
  }

  // ---- finding what's under the pointer ----
  function pick(x, y, slop = 0) {
    if (!built) return null;
    const list = built.parts.filter(p => p.mask && at[p.id]).reverse();
    for (const p of list) {
      const w = under(x, y, p.face); if (!w) continue; if (built.wrap) w[0] += Math.round((at[p.id].x - w[0]) / (built.wrap * 2 * Math.PI)) * built.wrap * 2 * Math.PI; const f = toPart(p, at[p.id]), r = slop / scale(), tries = slop && p.id !== BASE ? [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]] : [[0, 0]];
      for (const [dx, dy] of tries) { const [u, v] = f(w[0] + dx, w[1] + dy); if (inMask(p.mask, u, v, p.mask.fat)) return { id: p.id, p, w, u, v }; }
    }
    return null;
  }
  // the product's own flat map of itself: on a round product x is the way round it, in mm, and z the distance from its middle
  const under = (x, y, z) => built.wrap ? stage.onRound(x, y, z) : stage.onPlane(x, y, z);
  const spot = (x, y, z) => built.wrap ? stage.project([z * Math.sin(x / built.wrap), y, z * Math.cos(x / built.wrap)]) : stage.project([x, y, z]);
  const scale = () => stage.H / (2 * stage.cam.dist.v * Math.tan(stage.FOV / 2));   // px per mm at the letter
  const xy = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  let lastTouch = null;

  // ---- choosing ----
  function select(id, { keepPanel } = {}) {
    if (id !== sel) { if (!keepPanel) open = null; trial = null; }
    const was = sel; sel = id; if (id && was !== id) { say(P.nameFor(now(), id) + " selected"); const y = stage.cam.yaw, q = at[id] || P.poseOf(now(), id); if (built && built.wrap) { if (id !== BASE && q) { const a = q.x / built.wrap, b = a + Math.round((y.to - a) / (2 * Math.PI)) * 2 * Math.PI; y.to = clamp(y.to, b - 0.3, b + 0.3); } } else y.to = clamp(y.to, -0.3, 0.3); }
    document.body.classList.toggle("picked", !!id); glow(); if (was !== id || !bar.childElementCount) dress(true); fit(); stage.wake(); hint();
  }
  const glow = () => { for (const p of (built ? built.parts : [])) if (p.kind !== "scene") stage.pose(p.id, { glow: drag && drag.id === p.id ? 0.7 : hover === p.id ? (p.id === BASE ? 0.45 : 0.9) : carry && carry.aim && carry.aim.part === p.id ? 0.9 : sel === p.id && p.id !== BASE ? 0.25 : 0, ...(movable(p) && !(drag && drag.id === p.id) && !leaving.has(p.id) ? { lift: hover === p.id && !field ? unit() * 0.012 : 0 } : {}) }); };
  function setHover(id) { if (id === hover) return; hover = id; canvas.style.cursor = id && part(id).text !== undefined && sel === id ? "text" : movable(part(id)) ? "grab" : id ? "pointer" : ""; glow(); }

  // ---- the view: keeps the design in the clear space between the bars, and leans in to what's chosen ----
  function fit(quick) {
    if (!built) return;
    let x0 = -built.w / 2, x1 = built.w / 2, y0 = built.low ?? -built.h / 2, y1 = built.high ?? built.h / 2;
    for (const p of built.parts) if (movable(p) && !built.wrap && !built.still && at[p.id]) { const f = toWorld(p, at[p.id]), b = p.mask.box; for (const c of [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]]) { const [x, y] = f(...c); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    if (drag) return;
    const small = phone(), kb = keyboard(), top = small ? (items.length > 1 ? 106 : 64) + ($("#zoom").offsetHeight ? 40 : 0) : 76, bottom = kb ? kb + 16 : small ? (sel && !field ? tools.offsetHeight + 10 : trayHigh() + 14) : trayHigh() + 34 + Math.max($("#hint").hidden || sel ? 0 : $("#hint").offsetHeight, warn ? 40 : 0), left = small ? 14 : 74, right = small ? left : sel ? tools.offsetWidth + 30 : 40;
    const W = Math.max(120, stage.W - left - right), Hh = Math.max(110, stage.H - top - bottom);
    // a small letter sits smaller in the space than a large one, so the size you pick is something you can see
    const mix = small ? 0.16 : 0.38, big = P.sizes ? P.sizeMm[P.sizes[P.sizes.length - 1]] / P.sizeMm[shown().z] : 1, real = (y1 - y0) * (1 - mix + big * mix), ppm = Math.min(Hh / (real * 1.1), W / ((x1 - x0) * (real / (y1 - y0)) * 1.12)) * 0.96 * zoom;
    const c = stage.cam, p = sel && sel !== BASE && at[sel], near = p ? Math.max(field && !built.still ? 0.6 : open && !small ? 0.08 : built.near || 0.28, 1 - 1 / zoom) : 0, z = p ? (field ? (small && !built.still ? 1.25 : 1) : open && !small ? 1 : built.leanIn || 1.1) : 1;
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, to = { dist: stage.H / (2 * ppm * z * Math.tan(stage.FOV / 2)), x: mx + (p && !built.wrap ? (p.x - mx) * near : 0) + pan[0], y: my + (p ? (p.y - my) * near : 0) + pan[1], ox: left + W / 2 - stage.W / 2, oy: top + Hh / 2 - stage.H / 2 };
    for (const k in to) if (quick) c[k].snap(to[k]); else c[k].to = to[k];
    $("#zoomPct").textContent = Math.round(zoom * 100) + "%"; $("#zoomIn").disabled = zoom >= ZOOM[1] - 0.01; $("#zoomOut").disabled = zoom <= ZOOM[0] + 0.01; stage.wake();
  }
  let pan = [0, 0]; const ZOOM = [0.5, 5];
  // closer or further, keeping the spot under the pointer (or what's chosen) where it is
  function zoomTo(v, x, y) {
    const c = stage.cam, per = () => 2 * c.dist.to * Math.tan(stage.FOV / 2) / stage.H, a = per(); zoom = clamp(v, ...ZOOM); if (zoom <= 1) pan = [0, 0]; fit();
    if (x !== undefined && zoom > 1 && !(sel && sel !== BASE)) { const k = a - per(); pan = [pan[0] + (x - stage.W / 2 - c.ox.to) * k, pan[1] - (y - stage.H / 2 - c.oy.to) * k]; fit(); }
  }
  const resetView = () => { zoom = 1; pan = [0, 0]; stage.cam.yaw.to = P.view.yaw; stage.cam.pitch.to = P.view.pitch; fit(); };
  const keyboard = () => { const v = window.visualViewport; return field && v && innerHeight - v.height > 120 ? innerHeight - v.height : 0; };

  // ---- pointers: one finger or the mouse on a part moves it, anywhere else turns the view; two fingers size and turn ----
  const ptr = new Map(); let down = null, pinch = null;
  // a touch sends its mouse events after the typing has opened, and they would take the keyboard away again
  canvas.addEventListener("mousedown", e => { if (document.activeElement === ghost) e.preventDefault(); });
  canvas.addEventListener("pointerdown", e => {
    const [x, y] = xy(e); ptr.set(e.pointerId, [x, y]); try { canvas.setPointerCapture(e.pointerId); } catch { }
    if (document.activeElement !== ghost || !pick(x, y, 6)) canvas.focus({ preventScroll: true }); else e.preventDefault();
    if (ptr.size === 2) return startPinch();
    if (ptr.size > 2) return;
    const hit = pick(x, y, e.pointerType === "touch" ? 9 : 0); if (hit) lastTouch = { id: hit.id, at: [hit.u, hit.v, hit.p.face] };
    down = { x, y, lx: x, ly: y, hit, moved: false, pan: e.button === 2 || e.button === 1 || e.shiftKey, touch: e.pointerType === "touch" };
  });
  canvas.addEventListener("pointermove", e => {
    const [x, y] = xy(e); if (ptr.has(e.pointerId)) ptr.set(e.pointerId, [x, y]);
    if (pinch) return movePinch();
    if (!down) { if (e.pointerType !== "touch") { const h = pick(x, y); setHover(h && h.id); } return; }
    if (!down.moved) { if (Math.hypot(x - down.x, y - down.y) < (down.touch ? 8 : 4)) return; down.moved = true; hint(true); if (movable(down.hit && down.hit.p) && !down.pan) startMove(down.hit.id, down.x, down.y); }
    if (drag) return moveTo(x, y);
    const dx = x - down.lx, dy = y - down.ly; down.lx = x; down.ly = y; const c = stage.cam;
    if (down.pan) { pan = [pan[0] - dx / scale(), pan[1] + dy / scale()]; c.x.snap(c.x.to - dx / scale()); c.y.snap(c.y.to + dy / scale()); }
    else { c.yaw.to = built && built.wrap ? c.yaw.to - dx * 0.009 : clamp(c.yaw.to - dx * 0.007, -P.spin, P.spin); c.pitch.to = clamp(c.pitch.to + dy * 0.006, -0.45, 1.15); }
    stage.wake();
  });
  const lift = e => {
    const had = ptr.delete(e.pointerId); if (!had) return;
    if (pinch) { if (ptr.size < 2) endPinch(); return; }
    if (drag && down) { drop(e.type === "pointercancel"); down = null; return; }
    if (down && !down.moved && e.type === "pointerup") tap(down.hit, down.touch);
    if (!ptr.size) down = null;
  };
  canvas.addEventListener("pointerup", lift); canvas.addEventListener("pointercancel", lift); canvas.addEventListener("pointerleave", () => { if (!down) setHover(null); });
  canvas.addEventListener("contextmenu", e => e.preventDefault()); canvas.addEventListener("dblclick", e => { if (!pick(...xy(e))) resetView(); });
  // the wheel zooms over the product; ctrl + wheel (and a trackpad pinch) does anywhere, the edit pane too
  $("#work").addEventListener("wheel", e => { if (!e.ctrlKey && e.target !== canvas) return; e.preventDefault(); if (!drag) zoomTo(zoom * Math.exp(-e.deltaY * (e.ctrlKey ? 0.008 : 0.0011)), ...xy(e)); }, { passive: false });

  function tap(hit, touch) {
    hint(true); if (!hit) { stopTyping(); return select(null); }
    const id = hit.id, again = sel === id;
    if (hit.p.text !== undefined) {
      const t = now(), q = at[id], r = -q.a * D2R, dx = hit.w[0] - q.x, dy = hit.w[1] - q.y, lx = dx * Math.cos(r) - dy * Math.sin(r), ly = dx * Math.sin(r) + dy * Math.cos(r);
      if (hit.p.i !== undefined) { if (again) return type(hit.p.text, hit.p.i + (lx > 0 ? 1 : 0)); }
      else if (again || !touch) { const f = P.fieldAt ? P.fieldAt(t, ly, id) : hit.p.text, L = P.line(t, f); let best = 0, d = 1e9; for (let i = 0; i <= L.length; i++) { const k = Math.abs(L.at(i) - lx); if (k < d) { d = k; best = i; } } return type(f, best); }
      stopTyping(); return select(id); }
    stopTyping(); select(id);
    if (again) { const w = P.tools(now(), id).find(b => b.id === "words" || b.first || (touch && b.id === "letter")); if (w) openPanel(w.id, true); }
  }

  // ---- moving ----
  function startMove(id, x, y, grab) {
    const p = part(id); if (!p) return; stopTyping(); if (open) open = null;
    const z = p.face, q = at[id], w = under(x, y, z) || [q.x, q.y];
    drag = { kind: "move", id, z, shy: p.shy, grab: grab || [w[0] - q.x, w[1] - q.y], start: { ...q }, before: snap(), last: [x, y], why: "" };
    select(id); const s = stage.parts.get(id); s.x.k = s.y.k = 900; s.x.c = s.y.c = 58; stage.pose(id, { lift: unit() * 0.085 }); document.body.classList.add("dragging"); setHover(null); canvas.style.cursor = "grabbing"; glow(); buzz();
  }
  function moveTo(x, y) {
    const w = under(x, y, drag.z); if (!w) return; const id = drag.id, q = at[id], mm = 1 / scale(); let nx = w[0] - drag.grab[0], ny = w[1] - drag.grab[1];
    if (drag.shy) { q.x = nx; q.y = ny; drag.aim = P.aim ? P.aim(now(), { id }, w[0], w[1]) : null; tip(id, x, y); drag.bin = !part(id).keep && overTray(x, y); tray.classList.toggle("bin", drag.bin); stage.pose(id, { x: nx, y: ny, s: drag.bin ? 0.5 : 1 }); return stage.wake(); }
    // lines up with the middle, with other parts, and with their mirror image across the letter
    const others = built.parts.filter(p => movable(p) && p.id !== id).map(p => at[p.id]), tol = 7 * mm, try1 = (v, list) => { let b = null, d = tol; for (const c of list) if (Math.abs(v - c) < d) { d = Math.abs(v - c); b = c; } return b; };
    const sx = try1(nx, [0, ...others.flatMap(o => built.wrap ? [o.x, o.x + built.wrap * Math.PI, o.x - built.wrap * Math.PI] : Math.abs(o.x) > 3 ? [o.x, -o.x] : [])]), sy = try1(ny, [built.mid || 0, ...others.map(o => o.y)]), g = [];
    if (sx !== null) { nx = sx; g.push(["x", sx]); } if (sy !== null) { ny = sy; g.push(["y", sy]); }
    const key = g.join(); if (key !== drag.gk) { if (g.length && key.length > (drag.gk || "").length) buzz(); drag.gk = key; } guides = g;
    if (built.wrap) { q.x = nx; q.y = P.snapTo(now(), id, { ...q, y: ny }).pose.y; const c = stage.cam.yaw, a = q.x / built.wrap; c.to = clamp(c.to, a - 0.55, a + 0.55); }
    else { q.x = clamp(nx, -built.w * 0.95, built.w * 0.95); q.y = clamp(ny, -built.h * 0.85, built.h * 0.85); }
    tip(id, x, y); const name = part(id).kind === "name"; drag.why = clash(part(id), q, name ? o => o.kind === "charm" : null); drag.hops = !drag.why && name && !!clash(part(id), q); drag.bin = overTray(x, y); tray.classList.toggle("bin", drag.bin);
    stage.pose(id, { x: q.x, y: q.y, s: drag.bin ? 0.5 : 1 }); stage.wake();
  }
  const tip = (id, x, y) => { const s = stage.parts.get(id), [a, b] = drag.last; drag.last = [x, y]; if (s && !built.wrap) { s.lx.to = clamp(s.lx.to + (x - a) * 0.012, -0.38, 0.38); s.ly.to = clamp(s.ly.to + (y - b) * 0.012, -0.38, 0.38); } };
  const overTray = (x, y) => { const r = tray.getBoundingClientRect(), c = canvas.getBoundingClientRect(); return y + c.top > r.top - 6 && (!phone() ? x + c.left > r.left && x + c.left < r.right : true); };
  let shyTold = false;
  function drop(cancel) {
    const d = drag, t = now(), p = part(d.id), s = stage.parts.get(d.id); drag = null; guides = []; document.body.classList.remove("dragging"); tray.classList.remove("bin"); canvas.style.cursor = "";
    if (s) { s.x.k = s.y.k = 260; s.x.c = s.y.c = 27; } stage.pose(d.id, { lift: 0, lx: 0, ly: 0, s: 1 }); if (!p) { fit(); return dress(true); }
    if (cancel && !d.fresh) { at[d.id] = d.start; stage.pose(d.id, d.start); glow(); fit(); return dress(true); }
    if (d.bin || (cancel && d.fresh)) { const name = P.nameFor(t, d.id); sel = null; P.drop(t, d.id); if (!d.fresh) { remember(d.before); nudge(`${name} put away`, "Undo", undo); } else save(); refresh(); select(null); return dress(true); }
    if (d.shy) {
      const r = d.aim && P.land(t, { id: d.id }, d.aim);
      if (r) { if (r.rename) { moved(r.rename); flowed = true; sel = r.rename[sel] || sel; } if (snap() !== d.before) remember(d.before); for (const id in at) at[id] = P.poseOf(t, id) || at[id]; buzz(); if (r.say) nudge(r.say); }
      else { at[d.id] = { ...d.start }; stage.pose(d.id, d.start); if (!d.aim && !shyTold) { shyTold = true; nudge(WORDS.shy); } }
      refresh(); glow(); fit(); return dress(true); }
    let q = P.snapTo(t, d.id, at[d.id]).pose; const name = p.kind === "name", hop = name ? o => o.kind === "charm" : null, why = clash(p, q, hop);
    if (why) { const n = nearest(p, q, hop); if (n) { q = n; nudge(why === "off" ? `Popped back ${WORDS.onto}, so there's something to glue to` : why === "low" ? "Moved up a touch, so it still stands flat" : "Moved over a little, so the parts don't overlap"); } else if (!d.fresh) { q = d.start; nudge(WORDS.back); } }
    P.place(t, d.id, q); at[d.id] = { ...q, s: 1 }; stage.pose(d.id, { x: q.x, y: q.y }); buzz();
    if (snap() !== d.before) remember(d.before); refresh({ settle: name, mover: d.id, home: name ? homes(JSON.parse(d.before).items[cur]) : null }); glow(); fit(); dress(true);
  }
  const buzz = () => { if (!stage.calm && navigator.vibrate) try { navigator.vibrate(7); } catch { } };

  // ---- handles: size and tilt ----
  function grip(h, kind) {
    h.addEventListener("pointerdown", e => {
      e.preventDefault(); e.stopPropagation(); if (!sel || !part(sel)) return; h.setPointerCapture(e.pointerId); const id = sel, q = at[id], [x, y] = xy(e), c = spot(q.x, q.y, part(id).face);
      stopTyping(); drag = { kind, id, c, start: { ...q }, d0: Math.max(12, Math.hypot(x - c[0], y - c[1])), a0: Math.atan2(c[1] - y, x - c[0]), before: snap() }; document.body.classList.add("sizing"); glow(); hint(true);
    });
    h.addEventListener("pointermove", e => { if (!drag || drag.kind !== kind || !h.hasPointerCapture(e.pointerId)) return; const [x, y] = xy(e); if (kind === "size") sizeTo(Math.hypot(x - drag.c[0], y - drag.c[1]) / drag.d0); else turnTo(drag.start.a + (Math.atan2(drag.c[1] - y, x - drag.c[0]) - drag.a0) / D2R); });
    const end = e => { if (drag && drag.kind === kind) endShape(e.type === "pointercancel"); }; h.addEventListener("pointerup", end); h.addEventListener("pointercancel", end);
    h.addEventListener("keydown", e => { const k = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); e.stopPropagation(); kind === "size" ? bump(k) : tiltBy(-k * 3); } });
  }
  grip(hSize, "size"); grip(hTurn, "turn");
  // what a part can have done to it: grips.size is "steps" (the product's own sizes) or "scale" (any size between two limits)
  const grips = p => p.grips || (p.id === BASE ? { size: P.sizes && "steps" } : movable(p) && !p.shy ? { size: "scale", turn: true } : {}), steps = p => grips(p).size === "steps";
  const soft = (v, a, b) => v < a ? a - (a - v) * 0.12 : v > b ? b + (v - b) * 0.12 : v;   // a limit gives a little, then holds
  function sizeTo(k) {
    const id = drag.id, t = now();
    if (steps(part(id))) {
      const mm = P.sizeMm[t.z], all = P.sizes.map(z => P.sizeMm[z]), big = clamp(k * mm, Math.min(...all) * 0.85, Math.max(...all) * 1.1); drag.z = P.sizes.reduce((a, b) => Math.abs(P.sizeMm[b] - big) < Math.abs(P.sizeMm[a] - big) ? b : a);
      const s = (P.sizeMm[drag.z] * 0.75 + big * 0.25) / mm; if (drag.was !== drag.z) { if (drag.was) buzz(); drag.was = drag.z; }
      for (const p of built.parts) if (p.kind !== "scene") stage.pose(p.id, { s, x: at[p.id].x * s, y: at[p.id].y * s }); drag.words = P.sizeWords({ ...t, z: drag.z }, id, 1);
    } else { const [a, b] = P.sizeRange(t, id); at[id].s = soft(k, a, b); drag.edge = k < a ? "As small as prints well" : k > b ? "As big as it goes" : ""; drag.words = P.sizeWords(t, id, clamp(k, a, b)); stage.pose(id, { s: at[id].s }); }
  }
  function turnTo(a) {
    a = ((a + 180) % 360 + 360) % 360 - 180; const [lo, hi] = P.tilt; for (const s of [0, 15, 30, 45, -15, -30, -45]) if (Math.abs(a - s) < (s ? 2 : 3.5)) { a = s; break; }
    const q = at[drag.id]; q.a = soft(a, lo, hi); drag.edge = a < lo || a > hi ? "As far as it tilts" : ""; const r = Math.round(clamp(a, lo, hi)); drag.words = r ? `${Math.abs(r)}° ${r > 0 ? "up" : "down"}` : "Level"; if (r === 0 && drag.was) buzz(); drag.was = r; stage.pose(drag.id, { a: q.a });
  }
  function endShape(cancel) {
    const d = drag, t = now(); drag = null; document.body.classList.remove("sizing");
    if (part(d.id) && steps(part(d.id))) { const z = d.z; for (const p of built.parts) if (p.kind !== "scene" && (cancel || !z || z === t.z)) stage.pose(p.id, { s: 1, x: at[p.id].x, y: at[p.id].y }); if (z && z !== t.z && !cancel) change(t => { t.z = z; }, { geo: true }); glow(); return fit(); }
    if (cancel) { at[d.id] = d.start; stage.pose(d.id, d.start); return glow(); }
    const q = P.place(t, d.id, at[d.id]); at[d.id] = { ...q }; stage.pose(d.id, { a: q.a, s: q.s }); if (snap() !== d.before) remember(d.before);
    refresh({ settle: true, mover: d.id, home: homes(JSON.parse(d.before).items[cur]) }); glow(); dress();
  }

  // two fingers zoom and slide the view; put a second one down while dragging a part and they size and turn it
  function startPinch() {
    if (drag && drag.shy) { at[drag.id] = { ...drag.start }; stage.pose(drag.id, { ...drag.start, lift: 0, lx: 0, ly: 0 }); drag = null; }
    const [a, b] = [...ptr.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], id = drag && drag.id;
    const on = id && part(id) && grips(part(id)).turn; if (drag) { const s = stage.parts.get(drag.id); s.x.k = s.y.k = 260; s.x.c = s.y.c = 27; stage.pose(drag.id, { lift: 0, lx: 0, ly: 0 }); }
    const before = drag ? drag.before : snap(), q = on && at[id]; down = null; document.body.classList.remove("dragging"); guides = [];
    pinch = { on, d0: Math.hypot(a[0] - b[0], a[1] - b[1]), a0: Math.atan2(a[1] - b[1], b[0] - a[0]), m, zoom, pan: [...pan], yaw: stage.cam.yaw.to };
    drag = on ? { kind: "both", id, start: { ...q }, before } : null; if (on) document.body.classList.add("sizing"); hint(true);
  }
  function movePinch() {
    const [a, b] = [...ptr.values()]; if (!b) return; const k = Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d0, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (pinch.on) { const d = (Math.atan2(a[1] - b[1], b[0] - a[0]) - pinch.a0) / D2R; turnTo(drag.start.a + d); const w = drag.words; sizeTo(k); drag.words += " · " + w; const q = at[drag.id]; q.x = drag.start.x + (m[0] - pinch.m[0]) / scale(); q.y = drag.start.y - (m[1] - pinch.m[1]) / scale(); stage.pose(drag.id, { x: q.x, y: q.y }); }
    else { zoom = clamp(pinch.zoom * k, ...ZOOM); pan = [pinch.pan[0] - (m[0] - pinch.m[0]) / scale(), pinch.pan[1] + (m[1] - pinch.m[1]) / scale()]; fit(); }
  }
  function endPinch() { const on = pinch.on; pinch = null; ptr.clear(); if (on) endShape(); }

  // ---- typing straight on the product ----
  function type(f, i) {
    const t = now(), id = P.partOf(f, t), v = P.text(t, f); if (id && sel !== id) select(id); open = null; field = f; settle.said = false; group = null; ghost.value = v; ghost.maxLength = typeof P.textMax === "function" ? P.textMax(f, t) : P.textMax; ghost.setAttribute("aria-label", P.fieldName ? P.fieldName(f) : WORDS.type);
    document.body.classList.add("typing"); ghost.focus({ preventScroll: true }); const n = i === undefined ? ghost.value.length : i; ghost.setSelectionRange(n, n); dress(true); fit(); hint(true); glow(); restartCaret();
  }
  function stopTyping() { if (!field) return; const f = field, t = now(), was = snap(); field = null; group = null; document.body.classList.remove("typing"); ghost.blur(); const tidied = P.trim(t); if (snap() !== was) save(); if (tidied === true) refresh(); if (sel && sel !== BASE && (!P.has(t, sel) || (sel === P.partOf(f, t) && !P.text(t, f).trim()))) select(null); else dress(true); fit(); stage.wake(); }
  ghost.addEventListener("input", () => { if (!field) return; const f = field, v = ghost.value; change(t => { P.setText(t, f, v); }, { geo: true, tag: "type", mover: P.partOf(f, now()), quiet: true }); const kept = P.text(now(), f); if (kept !== v) { const i = Math.max(0, ghost.selectionStart - (v.length - kept.length)); ghost.value = kept; ghost.setSelectionRange(i, i); } refreshBar(); priceTag(); restartCaret(); });
  ghost.addEventListener("blur", () => setTimeout(() => { if (field && document.activeElement !== ghost) stopTyping(); }, 120));
  document.addEventListener("selectionchange", () => { if (field) { restartCaret(); stage.wake(); } });
  const restartCaret = () => { caret.style.animation = "none"; void caret.offsetWidth; caret.style.animation = ""; };
  if (window.visualViewport) visualViewport.addEventListener("resize", () => { document.documentElement.style.setProperty("--kb", keyboard() + "px"); fit(); });

  // ---- drawn over the 3D view: the outline, guides, sizes, caret ----
  function frame() {
    const dpr = Math.min(devicePixelRatio || 1, 2), W = stage.W, H = stage.H; if (over.width !== Math.round(W * dpr) || over.height !== Math.round(H * dpr)) { over.width = Math.round(W * dpr); over.height = Math.round(H * dpr); }
    pen.setTransform(dpr, 0, 0, dpr, 0, 0); pen.clearRect(0, 0, W, H); pen.lineJoin = pen.lineCap = "round"; if (!built) return;
    const path = (p, q, z) => { const f = toWorld(p, q); pen.beginPath(); for (const l of p.mask.ring) { l.forEach(([x, y], i) => { const [u, v] = f(x, y), [a, b] = spot(u, v, z); i ? pen.lineTo(a, b) : pen.moveTo(a, b); }); pen.closePath(); } };
    const live = id => { const s = stage.now(id); return { x: s.x, y: s.y, a: s.a, s: s.s }; }, stroke = (c, w, dash) => { pen.setLineDash(dash || []); pen.strokeStyle = c; pen.lineWidth = w; pen.stroke(); pen.setLineDash([]); };
    const run = (a, b, z) => { pen.beginPath(); const n = built.wrap ? 20 : 1; for (let i = 0; i <= n; i++) { const q = spot(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, z); i ? pen.lineTo(...q) : pen.moveTo(...q); } };
    for (const [ax, v] of guides) { const mid = built.mid || 0, wide = built.wrap ? built.wrap * 1.2 : built.w * 0.65, c = built.wrap ? stage.cam.yaw.v * built.wrap : 0; run(ax === "x" ? [v, mid - built.h * 0.62] : [c - wide, v], ax === "x" ? [v, mid + built.h * 0.62] : [c + wide, v], built.face); stroke("#fff", 4); stroke("#1c68c4", 1.5, [7, 6]); }
    const aim = (drag && drag.aim && !drag.bin && drag.aim) || (carry && carry.aim);
    if (aim && aim.line) { run(...aim.line, built.face + 0.5); stroke("#fff", 9); stroke("#1c68c4", 5); } if (aim && aim.part && part(aim.part)) { const q = part(aim.part); path(q, live(q.id), q.face); stroke("#fff", 6); stroke("#1c68c4", 3, [7, 5]); }
    const p = sel && part(sel), moving = drag && drag.kind === "move";
    if (p && stage.parts.has(sel)) {
      const q = live(sel), s = stage.now(sel), bad = moving && drag.why && !drag.bin;
      // where it will land: the shape of the pocket it glues into
      if (moving && !drag.bin && !drag.shy) { path(p, { ...at[sel], s: 1 }, (built.wrap ? p.face : built.face) + 0.3); pen.fillStyle = bad ? "rgb(214 138 24 / .25)" : "rgb(28 104 196 / .18)"; pen.fill(); stroke(bad ? "#c97a10" : "#1c68c4", 2, [5, 5]); }
      else if ((p.id !== BASE || drag) && !moving) { path(p, q, p.face + s.lift); stroke("rgb(255 255 255 / .95)", 5); stroke("#1c68c4", 2); }
      if ((p.id === BASE || p.rules) && (!drag || drag.kind === "pull") && !built.wrap && !field) ruler(p);
    }
    placeTools(p); placeCaret();
    const show = drag && (drag.kind === "move" ? (drag.bin ? "Let go to put it away" : drag.shy ? (drag.aim ? drag.aim.words : "") : drag.why ? "Let go and it'll find a spot" : drag.hops ? WORDS.room : guides.length ? (guides.some(g => g[1] === (g[0] === "y" ? built.mid || 0 : 0)) ? "Centred" : "Lined up") : "") : drag.edge ? `${drag.words} · ${drag.edge}` : drag.words);
    if (!carry) badge.hidden = !show; if (show) { badge.textContent = show; badge.classList.toggle("soft", !!(drag.why || drag.edge)); const b = boxOf(p); badge.style.transform = `translate(${clamp(b.cx, 90, W - 90)}px,${clamp(b.y0 - 46, 70, H - 60)}px) translateX(-50%)`; }
  }
  // how big it really is, along its side and (when the product says) its bottom
  function ruler(p) {
    for (const { axis, text, box } of p.rules || [{ axis: "y", text: `${built.h / 10} cm` }]) {
      const b = box || p.mask.box, gap = unit() * 0.06, q = at[p.id], f = built.face, [a, c] = axis === "x" ? [spot(b[0] + q.x, b[1] + q.y - gap, f), spot(b[2] + q.x, b[1] + q.y - gap, f)] : [spot(b[0] + q.x - gap, b[1] + q.y, f), spot(b[0] + q.x - gap, b[3] + q.y, f)], m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], [tx, ty] = axis === "x" ? [0, 6] : [6, 0];
      pen.beginPath(); pen.moveTo(...a); pen.lineTo(...c); for (const e of [a, c]) { pen.moveTo(e[0] - tx, e[1] - ty); pen.lineTo(e[0] + tx, e[1] + ty); } pen.strokeStyle = "#8a7a62"; pen.lineWidth = 1.5; pen.stroke(); pen.font = "600 13px system-ui,sans-serif"; const w = pen.measureText(text).width + 16; m[0] = clamp(m[0], w / 2 + 4, stage.W - w / 2 - 4); pen.fillStyle = "#fbf6ee"; pen.beginPath(); pen.roundRect(m[0] - w / 2, m[1] - 12, w, 24, 12); pen.fill(); pen.fillStyle = "#56627a"; pen.textAlign = "center"; pen.textBaseline = "middle"; pen.fillText(text, m[0], m[1] + 1); }
  }
  // a part's box on screen, and its corners as it's turned
  function boxOf(p) {
    const s = stage.now(p.id) || { ...at[p.id], lift: 0 }, f = toWorld(p, { x: s.x, y: s.y, a: s.a, s: s.s }), pts = p.mask.ring.flat(); let l = 1e9, r = -1e9, t = -1e9, b = 1e9, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const turnIt = -p.bake.a * D2R, c = Math.cos(turnIt), n = Math.sin(turnIt);
    for (const [x, y] of pts) { const dx = x - p.bake.x, dy = y - p.bake.y, u = dx * c - dy * n, v = dx * n + dy * c; l = Math.min(l, u); r = Math.max(r, u); t = Math.max(t, v); b = Math.min(b, v); const [wx, wy] = f(x, y), [sx, sy] = spot(wx, wy, p.face + s.lift); x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
    const ca = Math.cos(s.a * D2R) * s.s, sa = Math.sin(s.a * D2R) * s.s, corner = (u, v) => spot(s.x + u * ca - v * sa, s.y + u * sa + v * ca, p.face + s.lift); return { x0, x1, y0, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, br: corner(r, b), tr: corner(r, t), mid: corner((l + r) / 2, (t + b) / 2) };
  }
  const sideRoom = () => stage.W - (phone() ? 22 : tools.offsetWidth + 36);
  function placeTools(p) {
    const moving = drag && drag.kind === "move", showH = p && !moving && !field, G = p ? grips(p) : {}; hSize.hidden = !showH || !G.size; hTurn.hidden = !showH || !G.turn; placeEdges(showH ? p : null);
    tools.classList.toggle("away", !p && !field ? true : !!drag || (phone() && !!field));
    if (!p) return;
    const b = boxOf(p), far = phone() ? 8 : 0, out = (c, k) => { k += far; const dx = c[0] - b.mid[0], dy = c[1] - b.mid[1], d = Math.hypot(dx, dy) || 1; return [c[0] + dx / d * k, c[1] + dy / d * k]; };
    const [sx, sy] = out(b.br, 12), [tx, ty] = out(b.tr, 14), room = phone() ? tools.offsetTop - 22 : stage.H - 20, side = sideRoom(); hSize.style.transform = `translate(${clamp(sx, 22, side)}px,${clamp(sy, 80, room)}px)`; hTurn.style.transform = `translate(${clamp(tx, 22, side)}px,${clamp(ty, 80, room)}px)`;
  }
  function placeCaret() {
    caret.hidden = !field; $("#empty").hidden = !(field && !ghost.value); if (!field) return;
    const t = now(), id = P.partOf(field, t), L = P.line(t, field), s = L.point ? { x: 0, y: 0, a: 0 } : stage.now(id) || { ...P.poseOf(t, id), s: 1 }, p = part(id), z = L.z ?? (p ? p.face : built.face), c = Math.cos(s.a * D2R), n = Math.sin(s.a * D2R), put = (u, v) => spot(s.x + u * c - v * n, s.y + u * n + v * c, z);
    const i = ghost.selectionStart, j = ghost.selectionEnd, k = ghost.selectionDirection === "backward" ? i : j, ends = k => { if (!L.point) return [put(L.at(k), L.y + L.up), put(L.at(k), L.y - L.down)]; const q = L.point(k), x = -Math.sin(q.a * D2R), y = Math.cos(q.a * D2R); return [put(q.x + x * L.up, q.y + y * L.up), put(q.x - x * L.down, q.y - y * L.down)]; }, [a, b] = ends(k), len = Math.hypot(a[0] - b[0], a[1] - b[1]);
    caret.style.height = len + "px"; caret.style.transform = `translate(${a[0]}px,${a[1]}px) rotate(${Math.atan2(b[0] - a[0], a[1] - b[1]) + Math.PI}rad)`; caret.style.opacity = i === j ? "" : "0";
    if (i !== j) { const u = ends(i), v = ends(j); pen.beginPath(); [u[0], v[0], v[1], u[1]].forEach((q, k) => k ? pen.lineTo(...q) : pen.moveTo(...q)); pen.closePath(); pen.fillStyle = "rgb(28 104 196 / .34)"; pen.fill(); }
    ghost.style.transform = `translate(${clamp(b[0] - 20, 0, stage.W - 60)}px,${clamp(b[1] - 10, 0, stage.H - 40)}px)`; if (!ghost.value) $("#empty").style.transform = `translate(${a[0] + 10}px,${(a[1] + b[1]) / 2}px) translateY(-50%)`;
  }

  // ---- the toolbar and its panels ----
  const BIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg>', DUP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 9h10v10H9zM5 15V5h10"/></svg>'; let syncs = [];
  function refreshBar() {
    const list = sel ? P.tools(now(), sel) : []; bar.replaceChildren(...list.map(b => el("button", { type: "button", class: "tool" + (open === b.id ? " on" : "") + (b.act === "delete" ? " bin" : ""), "aria-expanded": b.panel ? String(open === b.id) : null, "data-id": b.id, onpointerdown: e => { if (field) e.preventDefault(); },
      onclick: () => { if (b.act === "edit") type(b.field || "x"); else if (b.act === "run") { open = null; change(b.run, { geo: true }); dress(true); } else if (b.act === "delete") remove(); else if (b.act === "copy") dupe(); else openPanel(open === b.id ? null : b.id); } }, b.dot ? el("i", { class: "dot", style: `background:${b.dot}` }) : el("i", { class: "ic", html: b.icon || (b.act === "delete" ? BIN : DUP) }), el("span", {}, b.label))));
    bar.style.setProperty("--cols", list.length > 5 ? Math.ceil(list.length / 2) : list.length || 1); $("#undo").disabled = !hist.length; $("#redo").disabled = !fut.length; return list;
  }
  const priceTag = () => { const total = P.total(items), price = $("#price"), m = P.money(total); if (price.textContent !== m) { price.textContent = m; price.classList.remove("bump"); void price.offsetWidth; price.classList.add("bump"); } };
  function dress(full) {
    if (full && open && !(sel && P.tools(now(), sel).some(b => b.id === open))) open = null;
    const list = refreshBar(); if (full) { const b = list.find(b => b.id === open && b.panel); panel.hidden = !b; syncs = []; panel.replaceChildren(...(b ? [el("button", { type: "button", class: "shut", "aria-label": "Close", onclick: () => openPanel(null) }, "×"), ...b.panel.map(section)] : [])); panel.dataset.n = b ? b.panel.length : 0; } else for (const f of syncs) f();
    if (!full && open) { const b = list.find(b => b.id === open); if (b && b.panel && String(b.panel.length) !== panel.dataset.n) { const a = panel.contains(document.activeElement) && document.activeElement.tagName === "INPUT", i = a && document.activeElement.selectionStart; dress(true); if (a) { const n = panel.querySelector("input[type=text]"); if (n) { n.focus(); n.setSelectionRange(i, i); } } } }
    priceTag();
    $("#useName").textContent = P.useName(now()); $("#items").hidden = items.length < 2; $("#items").replaceChildren(...items.map((t, i) => el("button", { type: "button", class: "chip" + (i === cur ? " on" : ""), "aria-pressed": String(i === cur), onclick: () => go(i) }, P.label(t))));
    tray.classList.toggle("full", !!P.canAdd(now())); const miss = P.missing(now()); $("#nameTile").hidden = !miss; if (miss) $("#nameTile").replaceChildren(el("b", {}, "Aa"), miss.label); stage.wake();
  }
  function openPanel(id, focus) { if (field) stopTyping(); if (trial) { trial = null; refresh(); } open = id; dress(true); fit(); if (focus) { const i = panel.querySelector("input[type=text]"); if (i) { i.focus(); i.select(); } } }
  let tryTimer = 0;
  const tryOn = (set, v, wait) => { if (!fine() || drag) return; clearTimeout(tryTimer); tryTimer = setTimeout(() => { const t = copyOf(now()); set(t, v); trial = t; refresh(); }, wait); }, tryOff = () => { clearTimeout(tryTimer); tryTimer = setTimeout(() => { if (trial) { trial = null; refresh(); } }, 60); };
  // one block of a panel. Hovering a font or colour tries it on; clicking keeps it
  function section(s) {
    const apply = (v, tag) => { clearTimeout(tryTimer); change(t => s.set(t, v), { geo: s.geo, tag, mover: sel === BASE ? null : sel }); }, live = (v, w) => ({ onpointerenter: e => { if (e.pointerType === "mouse") tryOn(s.set, v, w); }, onpointerleave: e => { if (e.pointerType === "mouse") tryOff(); } });
    const marks = (box, list) => { const f = () => { const g = s.get(); box.querySelectorAll("[data-i]").forEach(b => { const on = list[b.dataset.i] === g; b.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); }); }; syncs.push(f); f(); return box; };
    if (s.type === "note") return el("p", { class: "note" }, s.text);
    if (s.type === "colours") { const C = s.list || P.colours(), name = el("b", {}, s.get()); syncs.push(() => { name.textContent = s.get(); }); return el("div", {}, el("div", { class: "head" }, s.label || "Colour", name), marks(el("div", { class: "colours" }, C.map(([n, h, clear], i) => el("button", { type: "button", class: clear ? "clear" : "", "data-i": i, title: n, "aria-label": n, style: `background:${h}`, onclick: () => apply(n), ...live(n, 40) }))), C.map(c => c[0]))); }
    if (s.type === "fonts") { const list = [], box = el("div", { class: "fonts" }, s.groups.map(([g, fs]) => [el("div", { class: "head" }, g), fs.map(f => { list.push(f.key); return el("button", { type: "button", "data-i": list.length - 1, onclick: () => apply(f.key), ...live(f.key, 130) }, el("span", { style: `font:${f.weight} 24px/1.25 "${f.web}"` }, s.sample), el("small", {}, f.label)); })])); setTimeout(() => { const on = box.querySelector(".on"); if (!on) return; if (phone()) box.scrollLeft = Math.max(0, on.offsetLeft - 90); else if (box.parentNode === panel.children[1]) panel.scrollTop = Math.max(0, on.offsetTop - 130); }); return el("div", {}, el("div", { class: "head swipe" }, el("b", {}, "Font"), "swipe for more"), marks(box, list)); }
    if (s.type === "grid") return el("div", {}, el("div", { class: "head" }, s.label), marks(el("div", { class: "grid" + (s.small ? " small" : "") + (s.named ? " named" : "") }, s.items.map((o, i) => el("button", { type: "button", "data-i": i, title: o.title, "aria-label": o.title || o.text, onclick: () => apply(o.v) }, o.img ? el("img", { src: o.img, alt: "" }) : o.text, s.named && el("small", {}, o.title)))), s.items.map(o => o.v)));
    if (s.type === "choice") return el("div", {}, s.label && el("div", { class: "head" }, s.label), marks(el("div", { class: "choice" }, s.items.map((o, i) => el("button", { type: "button", "data-i": i, onclick: () => apply(o.v) }, el("b", {}, o.text), el("small", {}, o.small), o.price && el("em", {}, o.price)))), s.items.map(o => o.v)));
    if (s.type === "text") { const i = el("input", { type: "text", maxlength: s.max, placeholder: s.placeholder, value: s.get(), "aria-label": s.label, autocomplete: "off", oninput: e => apply(e.target.value, "text" + s.label) }); return el("label", {}, el("div", { class: "head" }, s.label), i); }
    // typed sizes: the product moves to the number once it's one that can be made
    if (s.type === "number") { const i = el("input", { type: "number", inputmode: "decimal", min: s.min, max: s.max, step: s.step || 1, value: s.get(), "aria-label": s.label, onchange: e => { const v = clamp(+e.target.value || s.get(), s.min, s.max); e.target.value = v; apply(v); }, oninput: e => { const v = +e.target.value; if (v >= s.min && v <= s.max) apply(v, "num" + s.label); } }); syncs.push(() => { if (document.activeElement !== i) i.value = s.get(); }); return el("label", { class: "num" }, el("span", {}, s.label), i, el("small", {}, s.unit ?? "mm")); }
    if (s.type === "button") return el("button", { type: "button", class: "btn wide", onclick: () => apply() }, s.text);
    if (s.type === "range") { const o = el("b", {}, s.words(s.get())), i = el("input", { type: "range", min: s.min, max: s.max, step: s.step || 1, value: s.get(), "aria-label": s.label, oninput: e => { o.textContent = s.words(+e.target.value); apply(+e.target.value, "range" + s.label); } }); return el("label", {}, el("div", { class: "head" }, s.label, o), i); }
  }
  function remove() { if (!sel || !P.tools(now(), sel).some(b => b.act === "delete")) return; stopTyping(); const id = sel, name = P.nameFor(now(), id); select(null); change(t => P.drop(t, id)); nudge(`${name} put away`, "Undo", undo); dress(true); }
  function dupe() { const id = sel, full = P.canAdd(now()); if (!part(id) || !P.copy || (part(id).kind !== "charm" && !P.tools(now(), id).some(b => b.act === "copy"))) return; if (full) return nudge(full); const before = snap(), n = P.copy(now(), id); remember(before); lastAdded(n); dress(); }
  const lastAdded = (id, home) => refresh({ settle: true, mover: id, home, fresh: true, then: () => { if (part(id)) select(id); } });

  // ---- the tray ----
  let trayH = 80; const all = () => document.body.classList.contains("all"), trayHigh = () => all() ? trayH : (trayH = tray.offsetHeight);
  function fillTray() {
    const strip = $("#strip"), list = P.trayItems(); let g; tray.hidden = !list.length && !P.missing(P.blank()); $("#trayFind").hidden = list.length < 30; $("#trayAll").hidden = !list.length;
    for (const c of list) { if (c.group && c.group !== g) { g = c.group; strip.append(el("div", { class: "thead" }, g)); } strip.append(tile(c)); }
    strip.addEventListener("wheel", e => { if (!e.deltaX && !all()) { strip.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    for (const [id, d] of [["#trayL", -1], ["#trayR", 1]]) $(id).onclick = () => strip.scrollBy({ left: d * 260, behavior: stage.calm ? "auto" : "smooth" });
    $("#trayAll").onclick = () => showAll(!all()); $("#find").oninput = find;
    new ResizeObserver(() => { if (!all()) tray.classList.toggle("short", strip.scrollWidth <= strip.clientWidth + 2); }).observe(strip);
  }
  function find() { const q = $("#find").value.trim().toLowerCase(); let n = 0; for (const b of $("#strip").children) { if (b.className === "thead") b.hidden = !!q; else { b.hidden = !b.title.toLowerCase().includes(q); if (!b.hidden) n++; } } $("#noFind").hidden = !!n; }
  // the tray opened right up, so everything in it can be seen at once
  function showAll(on) { if (on === all()) return; trayHigh(); if (on) { hint(true); stopTyping(); if (phone()) select(null); if (open) openPanel(null); } document.body.classList.toggle("all", on); const b = $("#trayAll"); b.setAttribute("aria-expanded", String(on)); b.querySelector("span").textContent = on ? "Close" : "See all"; $("#find").value = ""; find(); $("#strip").scrollTop = 0; }
  addEventListener("pointerdown", e => { if (all() && !tray.contains(e.target)) showAll(false); }, true);
  function tile(c) {
    const b = el("button", { type: "button", class: "tile", title: c.name, "aria-label": WORDS.add(c.name) }, el("img", { src: c.img, alt: "", draggable: "false" })); let s = null;
    b.addEventListener("pointerdown", e => { if (field && P.inserts) e.preventDefault(); if (e.button) return; s = { x: e.clientX, y: e.clientY, c }; });
    b.addEventListener("pointermove", e => {
      if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y, pull = e.pointerType === "mouse" ? Math.hypot(dx, dy) > 6 : !all() && -dy > 10 && -dy > Math.abs(dx);
      if (!s.on && pull) {
        const full = P.canAdd(now()); if (full) { s = null; return nudge(full); } s.on = true; b.setPointerCapture(e.pointerId); showAll(false); b.dataset.dragged = "1"; s.before = snap();
        if (P.aim) { hint(true); stopTyping(); carry = s; $("#carried").src = c.img; document.body.classList.add("carrying"); } else { s.id = P.add(now(), c.e); pullOut(s, xy(e)); } }
      if (s.on) { s.p = xy(e); if (carry === s) carryTo(...s.p); else if (drag && drag.id === s.id) moveTo(...s.p); } });
    const end = e => { const q = s; s = null; if (!q || !q.on) return; setTimeout(() => delete b.dataset.dragged); if (carry === q) return putDown(e.type === "pointercancel"); q.done = e.type; if (drag && drag.id === q.id) drop(e.type === "pointercancel"); };
    b.addEventListener("pointerup", end); b.addEventListener("pointercancel", end);
    b.addEventListener("click", () => {
      if (b.dataset.dragged) return; const full = P.canAdd(now()); if (full) return nudge(full); hint(true); showAll(false);
      if (field && P.inserts) { const v = ghost.value, i = ghost.selectionStart; if (v.length + c.e.length > ghost.maxLength) return nudge(WORDS.full); ghost.value = v.slice(0, i) + c.e + v.slice(ghost.selectionEnd); ghost.setSelectionRange(i + c.e.length, i + c.e.length); ghost.dispatchEvent(new Event("input")); return; }
      const on = sel; stopTyping(); const before = snap(), id = P.add(now(), c.e, on); if (!id) return nudge(WORDS.full); remember(before); lastAdded(id); dress(); });
    return b;
  }
  // something from the tray that becomes part of what's there (a picture in a name, a bead on a rope): carried as a picture
  function carryTo(x, y) { const w = !overTray(x, y) && under(x, y, built.face); carry.aim = w ? P.aim(now(), { e: carry.c.e }, w[0], w[1]) : null; $("#carried").style.transform = `translate(${x}px,${y}px)`; badge.hidden = !carry.aim; if (carry.aim) { badge.textContent = carry.aim.words; badge.classList.remove("soft"); badge.style.transform = `translate(${clamp(x, 90, stage.W - 90)}px,${Math.max(70, y - 78)}px) translateX(-50%)`; } glow(); stage.wake(); }
  function putDown(cancel) { const c = carry, t = now(); carry = null; document.body.classList.remove("carrying"); badge.hidden = true; glow(); stage.wake(); if (cancel || !c.aim) return; const r = P.land(t, { e: c.c.e }, c.aim); if (!r) return nudge(WORDS.full); if (r.rename) { moved(r.rename); flowed = true; } if (snap() !== c.before) remember(c.before); buzz(); if (r.say) nudge(r.say); refresh({ then: () => { if (r.id && part(r.id)) select(r.id); } }); dress(true); }
  // a charm pulled out of the tray: it's made as soon as it can be, and follows the pointer from there
  function pullOut(s, p) {
    hint(true); stopTyping(); s.p = p;
    refresh({ then: () => { const q = part(s.id); if (!q) return; const w = under(...s.p, q.face) || [0, 0]; at[s.id].x = w[0]; at[s.id].y = w[1]; stage.pose(s.id, { x: w[0], y: w[1] }, true); startMove(s.id, ...s.p, [0, 0]); drag.before = s.before; drag.fresh = true; moveTo(...s.p); if (s.done) drop(s.done === "pointercancel"); } });
  }
  $("#nameTile").onclick = () => { hint(true); const m = P.missing(now()); if (m) type(m.field); };

  // ---- small steps from the keyboard ----
  function shove(dx, dy) { if (part(sel).shy) { const r = P.nudgeBy && P.nudgeBy(copyOf(now()), sel, dx, dy); if (!r) return; const id = sel; if (r.rename) { moved(r.rename); flowed = true; sel = r.rename[id] || id; } change(t => { P.nudgeBy(t, id, dx, dy); }, { tag: "move" }); return glow(); } const t = now(), q = { ...at[sel] }, s = P.snapTo(t, sel, { ...q, x: q.x + dx * Math.max(built.w / 100, P.stepMm || 0), y: q.y + dy * Math.max(built.h / 100, P.stepMm || 0) }).pose, p = part(sel), why = clash(p, s); if (why && !clash(p, q)) { const st = stage.parts.get(sel); if (!stage.calm) { st.lx.d += dx * 3; st.ly.d -= dy * 3; stage.wake(); } return nudge(why === "off" ? "That's the edge of where it can glue on" : why === "low" ? WORDS.low : "Those two would touch"); } const id = sel; change(t => P.place(t, id, s), { tag: "move" + id }); }
  function bump(k) { const id = sel; if (!part(id)) return; if (steps(part(id))) return change(t => { t.z = P.sizes[clamp(P.sizes.indexOf(t.z) + k, 0, P.sizes.length - 1)]; }, { geo: true }); if (!grips(part(id)).size) return; const [a, b] = P.sizeRange(now(), id), v = 1 + k * 0.06; if ((v > b && b < 1.01) || (v < a && a > 0.99)) return nudge(k > 0 ? "That's as big as it goes" : "Any smaller and it wouldn't print well"); change(t => P.place(t, id, { ...at[id], s: clamp(v, a, b) }), { geo: true, tag: "size" + id, mover: id }); }
  function tiltBy(d) { const id = sel; if (!part(id) || !grips(part(id)).turn) return; change(t => P.place(t, id, { ...at[id], a: at[id].a + d }), { geo: true, tag: "turn" + id, mover: id }); }
  addEventListener("keydown", e => {
    if (document.querySelector("dialog[open]")) return; const k = e.key, ctrl = e.ctrlKey || e.metaKey, a = document.activeElement, typing = a === ghost, inBox = !typing && a && a.matches("input,textarea");
    if (ctrl && !inBox && /^[zy]$/i.test(k)) { e.preventDefault(); return k.toLowerCase() === "y" || e.shiftKey ? redo() : undo(); }
    if (typing) { if (k === "Escape" || k === "Enter") { e.preventDefault(); stopTyping(); canvas.focus({ preventScroll: true }); } return; }
    if (k === "Escape") { if (all()) showAll(false); else if (!uses.hidden) shutUses(); else if (open) openPanel(null); else select(null); return; } if (inBox || drag) return;
    if (k === "Tab" && a === canvas) { const ids = built.parts.filter(p => p.mask).map(p => p.id), i = sel ? ids.indexOf(sel) : e.shiftKey ? ids.length : -1, n = ids[i + (e.shiftKey ? -1 : 1)]; if (n) { e.preventDefault(); select(n); } return; }
    if (ctrl && k.toLowerCase() === "d" && sel) { e.preventDefault(); return dupe(); } if (ctrl || e.altKey) return; if (!sel) { if (a === canvas && /^[+=_-]$/.test(k)) zoomTo(/[+=]/.test(k) ? zoom * 1.3 : zoom / 1.3); return; } const mv = movable(part(sel)), onButton = a && a.matches("button");
    if (mv && k.startsWith("Arrow")) { const n = e.shiftKey ? 5 : 1, d = { ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, n], ArrowDown: [0, -n] }[k]; e.preventDefault(); return shove(...d); }
    if (k === "Delete" || k === "Backspace") { e.preventDefault(); return remove(); }
    if (mv && k === "[") return tiltBy(3); if (mv && k === "]") return tiltBy(-3); if (k === "+" || k === "=") return bump(1); if (k === "-" || k === "_") return bump(-1);
    if (onButton && (k === " " || k === "Enter")) return; const f = P.fieldOf(sel, now()); if (k === "Enter" && f !== null) { e.preventDefault(); return type(f); }
    if (k.length === 1 && k !== " ") { if (f !== null) type(f); else if (P.typeLetter && sel === BASE) { e.preventDefault(); let ok; change(t => { ok = P.typeLetter(t, k); }, { geo: true, tag: "letter" }); } }
  });

  // ---- edges that pull: a hole made wider or taller by hand ----
  const edgeBox = $("#edges");
  function placeEdges(p) {
    const list = p && grips(p).edges || []; while (edgeBox.childElementCount < list.length) edgeBox.append(edgeGrip(edgeBox.childElementCount));
    [...edgeBox.children].forEach((b, i) => { const g = list[i]; b.hidden = !g; if (!g) return; b.dataset.axis = g.axis; b.setAttribute("aria-label", g.label); const q = spot(...g.at, p.face), o = spot(0, 0, p.face), d = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, k = phone() ? 20 : 14; b.style.transform = `translate(${clamp(q[0] + (q[0] - o[0]) / d * k, 22, sideRoom())}px,${clamp(q[1] + (q[1] - o[1]) / d * k, 80, phone() ? tools.offsetTop - 22 : stage.H - 20)}px)`; });
  }
  function edgeGrip(i) {
    const b = el("button", { type: "button", class: "grip edge", html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8l-4 4 4 4M16 8l4 4-4 4M4 12h16"/></svg>' }), g = () => grips(part(sel)).edges[i];
    b.addEventListener("pointerdown", e => { e.preventDefault(); e.stopPropagation(); if (!part(sel)) return; b.setPointerCapture(e.pointerId); stopTyping(); const from = xy(e), o = g(), f = part(sel).face, c = spot(0, 0, f), q = spot(...o.at, f); drag = { kind: "pull", id: sel, e: o.id, u: [q[0] - c[0], q[1] - c[1]], from, mm: Math.hypot(...o.at), start: copyOf(now()) }; document.body.classList.add("sizing"); hint(true); });
    b.addEventListener("pointermove", e => { if (!drag || drag.kind !== "pull" || !b.hasPointerCapture(e.pointerId)) return; const [x, y] = xy(e), l = Math.hypot(...drag.u) || 1, far = ((x - drag.from[0]) * drag.u[0] + (y - drag.from[1]) * drag.u[1]) / l / l * drag.mm, t = copyOf(drag.start), r = P.pull(t, drag.e, far * 2); drag.words = r.words; drag.edge = r.edge; trial = t; refresh(); });
    const end = e => { if (!drag || drag.kind !== "pull") return; const t = trial; drag = null; trial = null; document.body.classList.remove("sizing"); if (t && e.type !== "pointercancel") change(n => { for (const k in n) delete n[k]; Object.assign(n, t); }, { geo: true }); else refresh(); glow(); fit(); dress(); }; b.addEventListener("pointerup", end); b.addEventListener("pointercancel", end);
    b.addEventListener("keydown", e => { const k = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (!k) return; e.preventDefault(); e.stopPropagation(); const id = g().id; change(t => { P.pull(t, id, k * (e.shiftKey ? 10 : 1)); }, { geo: true, tag: "pull" + id }); }); return b;
  }

  // ---- several pieces in one order ----
  function go(i) { stopTyping(); sel = null; open = null; cur = i; at = {}; save(); select(null); refresh(); dress(true); }
  function addPiece() { if (items.length >= P.maxItems) return nudge(`That's ${P.maxItems} in one order, the most it holds`); const b = snap(); items.push(P.another(now())); remember(b); go(items.length - 1); nudge(WORDS.added); }
  function removePiece() { if (items.length < 2) return; const b = snap(); items.splice(cur, 1); remember(b); go(Math.min(cur, items.length - 1)); nudge(WORDS.gone, "Undo", undo); }

  // ---- words on screen ----
  let nTimer = 0; const say = t => { $("#say").textContent = t; };
  function nudge(text, act, fn) { const n = $("#nudge"); n.replaceChildren(text, ...(act ? [el("button", { type: "button", onclick: () => { n.hidden = true; fn(); } }, act)] : [])); n.hidden = true; void n.offsetWidth; n.hidden = false; clearTimeout(nTimer); nTimer = setTimeout(() => { n.hidden = true; }, act ? 4600 : 3400); }
  function hint(done) { if (done && !$("#hint").hidden) { $("#hint").hidden = true; fit(); try { localStorage.setItem(P.storeKey + "-seen", "1"); } catch { } } }

  // ---- the top bar and dialogs ----
  $("#undo").onclick = undo; $("#redo").onclick = redo; $("#view").onclick = resetView; $("#zoomIn").onclick = () => zoomTo(zoom * 1.3); $("#zoomOut").onclick = () => zoomTo(zoom / 1.3); $("#zoom").addEventListener("pointerdown", e => { if (field) e.preventDefault(); });
  const uses = $("#uses"), useBtn = $("#use"); const shutUses = () => { uses.hidden = true; useBtn.setAttribute("aria-expanded", "false"); };
  useBtn.onclick = () => { if (!uses.hidden) return shutUses(); stopTyping(); select(null); syncs = []; const draw = () => { syncs = []; uses.replaceChildren(...P.usePanel(now()).map(section), el("div", { class: "row" }, P.maxItems > 1 && el("button", { type: "button", class: "btn", onclick: () => { shutUses(); addPiece(); } }, WORDS.another), items.length > 1 && el("button", { type: "button", class: "btn", onclick: () => { shutUses(); removePiece(); } }, WORDS.drop), el("button", { type: "button", class: "btn", onclick: () => { shutUses(); $("#loadText").value = ""; $("#loadErr").textContent = ""; $("#loadDlg").showModal(); } }, "Open a code"))); }; draw(); uses.hidden = false; useBtn.setAttribute("aria-expanded", "true"); uses.onclick = e => { if (!uses.hidden && e.target.closest(".choice,.grid,.btn")) draw(); }; };
  addEventListener("pointerdown", e => { if (!uses.hidden && !uses.contains(e.target) && !useBtn.contains(e.target)) shutUses(); }, true);
  async function openCode(text) { const d = await P.decode(text); stopTyping(); const b = snap(); items = d.items; if (d.n) orderName = d.n; cur = 0; if (b) remember(b); go(0); }
  $("#finish").onclick = () => { stopTyping(); select(null); $("#orderName").value = orderName; $("#doneStep").hidden = true; $("#nameStep").hidden = false; $("#sum").replaceChildren(...items.map(t => el("li", {}, P.describe(t), el("b", {}, " " + P.money(P.priceOf(t))))), ...(P.extraLine && P.extraLine(items) ? [el("li", {}, P.extraLine(items))] : [])); $("#sumWarn").textContent = warn; $("#sumWarn").hidden = !warn; $("#doneDlg").showModal(); };
  $("#nameForm").onsubmit = async e => { e.preventDefault(); orderName = $("#orderName").value.trim(); save(); const code = await P.encode(orderName, items); $("#code").textContent = code; $("#nameStep").hidden = true; $("#doneStep").hidden = false; };
  const copyText = async (t, m) => { try { await navigator.clipboard.writeText(t); nudge(m); } catch { const r = document.createRange(); r.selectNodeContents($("#code")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); nudge("Selected: press copy on your keyboard"); } };
  $("#copyCode").onclick = () => copyText($("#code").textContent, "Code copied"); $("#copyLink").onclick = () => copyText(location.href.split("#")[0] + "#" + $("#code").textContent, "Link copied");
  document.querySelectorAll("[data-close]").forEach(b => b.onclick = () => b.closest("dialog").close());
  $("#loadForm").onsubmit = async e => { e.preventDefault(); try { await openCode($("#loadText").value); $("#loadDlg").close(); nudge("Design opened"); } catch (x) { $("#loadErr").textContent = "Can't open that: " + x.message; } };

  (async () => {
  // Templates use the same undo stack and refresh path as the built-in tools.
  if (window.y5Setup) window.y5Setup(P, (design, add) => {
    stopTyping();
    const before = snap();
    if (add) { items.push(design); cur = items.length - 1; }
    else items[cur] = design;
    remember(before);
    go(cur);
  });
    stage.cam.yaw.snap(P.view.yaw + 0.24); stage.cam.pitch.snap(P.view.pitch + 0.08); await P.init(); fillTray(); let coded = false;
    const protectedProduct = ["grilles","passthroughs"].includes(window.RT3D_SHOP?.kind);
    let fragment = location.hash;
    try { fragment = decodeURIComponent(fragment); } catch (err) { if (protectedProduct) throw err; fragment = ""; }
    let mine = null; const m = fragment.match(/(?:RT[A-Z]|BBZ)\d+-[\w-]+/); if (m) try { const d = await P.decode(m[0]); 
      // a shared link opens over your saved designs, so Undo brings them back, and a reload keeps your changes to it
      if (!protectedProduct) try { const s = JSON.parse(localStorage.getItem(P.storeKey) || "null"); if (s && s.items && s.items.length) mine = { items: s.items.map(P.tidy), cur: clamp(s.cur | 0, 0, s.items.length - 1) }; } catch { }
      items = d.items; orderName = d.n; coded = true;
      if (!protectedProduct) { if (mine && JSON.stringify(mine.items) !== JSON.stringify(items)) hist.push(JSON.stringify(mine)); else mine = null; save(); try { const s = JSON.parse(localStorage.getItem(P.storeKey)); if (JSON.stringify(s.items) === JSON.stringify(items)) history.replaceState(null, "", location.pathname + location.search); } catch { } } } catch (e) { nudge("That link's code couldn't be opened: " + e.message); }
    if (!coded) try { const s = JSON.parse(localStorage.getItem(P.storeKey) || "null"); if (s && s.items && s.items.length) { items = s.items.map(P.tidy); cur = clamp(s.cur | 0, 0, items.length - 1); orderName = s.orderName || ""; } } catch { }
    if (!items.length) items = [P.starter()];
    try { $("#hint").hidden = !!localStorage.getItem(P.storeKey + "-seen"); } catch (err) { if (protectedProduct) throw err; $("#hint").hidden = false; }
    dress(true); refresh({ then: () => { fit(true); stage.cam.dist.v *= 1.12; resetView(); document.body.classList.add("ready"); if (mine) nudge("Shared design opened over your saved one", "Undo", undo); } });
  })();
  // for the shop page around it (shop/shop.js), and testing by hand in the preview
  window.RT3D_WS = { P, go, type, select, nudge, addPiece, resetView, openCode, stopTyping, zoomTo, get zoom() { return zoom; }, get cur() { return cur; }, stage, where: id => boxOf(part(id)), spot, undo, get warn() { return warn; }, get field() { return field; }, get items() { return items; }, get at() { return at; }, get sel() { return sel; }, get built() { return built; }, get busy() { return running || !!want; }, clash: id => clash(part(id), at[id]), code: () => P.encode(orderName, items) };
})();
