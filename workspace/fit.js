// Made by customiser-v2/pages/build.mjs from the shop's rt3d-v4-guard.js: edit that, not this.
"use strict";
(() => {
  const S = window.RT3D_SHOP; if (!S) return;
  const fonts = () => DesignCode.FONTS, web = k => `${fonts()[k].weight}|${fonts()[k].web}`;
  // Intercept unsupported text before either letters editor strips it.
  if (S.kind === "letters") {
    const problem = value => {
      const bad = [...new Set([...value].filter(c => !/^[a-zA-Z]$/.test(c)))];
      if (bad.length) return "We can’t make " + bad.map(c => c.trim() ? "“" + c + "”" : "spaces").join(", ") + " in wall letters. Use A to Z.";
      return value.length > 16 ? "Use up to 16 letters per name." : "";
    };
    window.addEventListener("input", e => {
      const target = e.target;
      if (!["ghost", "word"].includes(target.id)) return;
      if (e.isComposing) { e.stopImmediatePropagation(); return; }
      const value = target.value;
      if (!problem(value)) return;
      e.stopImmediatePropagation();
      const ws = window.RT3D_WS;
      const prior = ws ? ws.items[ws.cur].x : state.w[state.cur].x;
      target.value = prior;
      const dialog = document.createElement("dialog");
      dialog.id = "letterCorrection";
      dialog.setAttribute("aria-label", "Check your wall letters");
      dialog.style.cssText = "width:min(90vw,24rem);max-width:95vw;margin:auto;padding:22px;border:0;border-radius:18px;background:white;color:#162946";
      dialog.innerHTML = '<form><label><strong>Check your wall letters</strong><input style="display:block;width:100%;padding:10px;margin:14px 0;font-size:18px;border:1px solid #758ba8;border-radius:12px;box-sizing:border-box"></label><p role="alert" style="overflow-wrap:anywhere;margin-bottom:16px"></p><button style="width:100%;min-height:48px;border:0;border-radius:26px;background:#1765ba;color:white;font:inherit;font-weight:bold" type="submit">Use this spelling</button><button style="display:block;margin:8px auto 0;padding:10px;min-height:44px;border:none;background:white;color:#164979;font:inherit;font-weight:bold" type="button">Cancel edit</button></form>';
      document.body.append(dialog);
      const field = dialog.querySelector("input"), form = dialog.querySelector("form");
      field.value = value;
      const check = () => {
        const message = problem(field.value);
        dialog.querySelector("p").textContent = message;
        const apply = dialog.querySelector("button");
        apply.disabled = !!message || !field.value;
        apply.style.opacity = apply.disabled ? "0.5" : "1";
      };
      field.oninput = check; check();
      dialog.querySelector('[type="button"]').onclick = () => dialog.close();
      dialog.onclose = () => dialog.remove();
      form.onsubmit = event => {
        event.preventDefault();
        if (!field.value || problem(field.value)) return;
        dialog.close();
        if (ws) ws.type("x");
        target.value = field.value;
        target.dispatchEvent(new Event("input", { bubbles: true }));
      };
      dialog.showModal(); field.focus();
    }, true);
  }
  // each product: where its designs sit in a code, how to read one, what one is called, and the step its words are in (step-by-step designer)
  const flat = (engine, one, step = "stepWords", set) => ({ list: "o", read: c => engine().decode(c, fonts()), write: t => engine().encode({ o: [t] }, fonts()), one, step, set });
  const K = {
    "bag-tags": { list: "t", read: c => DesignCode.decodeTags(c), one: "Tag", step: "stepText" },
    "bumpers": { list: "b", read: c => DesignCode.decode(c), one: "Bumper" },
    "letters": { list: "w", read: c => DesignCode.decodeLetters(c), one: "Name", step: "stepName" },
    "initials": { list: "i", read: c => Initials.decode(c, fonts()), one: "Letter", step: "stepName" },
    "beads": { list: "g", read: c => Beads.decode(c, fonts()), one: "Garland", step: "stepWords" },
    "deskplates": flat(() => Plates, "Plate"),
    "magnets": flat(() => Magnets, "Magnet", "stepWords", ["RTM", 4]),
    "ornaments": flat(() => Ornaments, "Ornament", "stepWords", ["RTO", 3]),
  }[S.kind];
  if (!K) return;

  // ---- 1. does the name fit? ----
  const used = t => (t.s === "name" ? t.l.slice(0, 1) : t.l.slice(0, 2)).filter(l => l.x.trim());
  const load = list => Promise.all(list.map(([f, x]) => document.fonts.load(`${fonts()[f].weight} 40px "${fonts()[f].web}"`, x || "A")));
  const tooLong = (words, thing) => `"${words}" is too long for this ${thing}: try shorter words, a narrower font or a bigger size.`;
  // the height of a tag's letters as really drawn (mm). The tag engine shrinks a long name without end; the magnet and
  // ornament engines stop at 1.5 mm and call that too long, so a tag does too
  const SMALLEST = 1.5;
  function tagHeights(t, lines) {
    const draw = Engine.drawText, seen = [];
    Engine.drawText = function (g, x, f, em, gap, cx, cy, measureOnly) { if (!measureOnly) seen.push(em * 0.72); return draw.apply(this, arguments); };
    try { Tags.layout({ ...t, l: lines.map(l => ({ x: l.x, font: web(l.f) })) }, 0.5); } finally { Engine.drawText = draw; }
    if (seen.length < lines.length || !seen.every(Number.isFinite)) throw Error("Missing tag measurements");
    return seen.slice(-lines.length);
  }
  const FITS = {
    "bag-tags": async t => { const lines = used(t); if (!lines.length) return ""; await load(lines.map(l => [l.f, l.x])); const i = tagHeights(t, lines).findIndex(h => h < SMALLEST); return i < 0 ? "" : tooLong(lines[i].x.trim(), "tag"); },
    // the engine's own limit, on the same picture it uses for the real thing
    flat: engine => async t => { const lines = used(t); if (!lines.length) return ""; await load(lines.map(l => [l.f, l.x])); return engine().layout({ ...t, l: lines.map(l => ({ x: l.x, font: web(l.f) })) }, 0.3).warn.find(w => w.includes("is too long for this")) || ""; },
    // round the bottle: too long, off the flat part of the wall, or two names on the same spot
    "bumpers": async b => { const lines = b.t.filter(l => l.x.trim()); if (!lines.length) return ""; await load(lines.map(l => [l.f, l.x])); if (window.RT3D_WS) return (await RT3D_WS.P.check(b))[0] || ""; const prof = boot(b.p).prof; return fitProblems(prof, designFor(b, prof))[0] || ""; },
    // the name is one piece glued on the letter, so it has the letter's own limit (Initials.MAX_W, the widest that prints in one piece)
    "initials": async t => {
      const x = (t.x || "").trim(); if (!x) return ""; const H = Initials.SIZES[t.z] || Initials.SIZES.M, cap = H * t.ns / 100, x2 = Initials.line2(t), f2 = fonts()[t.f2] ? t.f2 : Initials.LINE2_FONT;
      await load([[t.f, x], [f2, x2]]); const g = document.createElement("canvas").getContext("2d"), wide = (s, f, h) => Engine.drawText(g, s, web(f), h / 0.72, 0, 0, 0, true);
      const edge = Initials.backing(t) ? 2 * Math.max(1.6, cap * 0.16) : 0, a = wide(x, t.f, cap) + edge, b = x2 ? wide(x2, f2, cap * (t.n2 || Initials.DEFAULTS.n2) / 100) + edge : 0;
      return Math.max(a, b) <= Initials.MAX_W ? "" : `"${b > a ? x2 : x}" comes out ${Math.round(Math.max(a, b) / 10)} cm wide, too wide to print in one piece (${Math.floor(Initials.MAX_W / 10)} cm at most): make the name smaller, shorten it or pick a smaller letter.`;
    },
  };
  FITS.deskplates = FITS.flat(() => Plates); FITS.magnets = FITS.flat(() => Magnets); FITS.ornaments = FITS.flat(() => Ornaments);
  // garlands and wall letters are a separate piece for each letter, so no name is too long for them
  async function misfit(items) {
    if (FITS[S.kind]) for (const [i, t] of items.entries()) { try { const why = await FITS[S.kind](t); if (why) return { i, why }; } catch (e) { return { i, retry: true, why: "We couldn’t check the fit. Check your connection and try again." }; } }
    return null;
  }

  window.RT3D_FIT = { misfit, one: K.one };
})();
