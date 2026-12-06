// Your 3D Designer on GitHub Pages (https://rt3d-designs.github.io), shared by every page of the site.
// 2026-12-01 (the user: "bring the GitHub website in line with the live version so we can advertise that website as the
// place to go off marketplace to design, get a code and then pay cash after when collecting"):
//  - the top bar and "Personalise it" sheet are the store's (snippets/rt3d-nav.liquid), with the store's look (look.css,
//    made from the store's rt3d-shop.css by site-build.mjs); "Made to size" goes to its shelf on the front page and
//    "Ready-made gifts" to the store's ready-made collection (only the customisers are on this site)
//  - ordering here is cash on pickup: on a designer, the name and code windows say to paste the code into our Facebook
//    Marketplace chat and pay cash when collecting in Perth (no eBay, no cart)
//  - "More you can make yours" under each designer
// Prices ("from $…") come from shop.json, which site-build.mjs writes from the live store when the site is published.
(() => {
  "use strict";
  // folder: picture | pill name | sheet name | one line | the store's product (for its price)
  const TOOLS = {
    ornaments: ["ornaments", "Ornaments", "Christmas ornaments", "Baubles, stars, stockings and surfboards with their name on the front.", "custom-christmas-ornament"],
    deskplates: ["deskplates", "Desk plates", "Desk plates", "A name plate with its own stand. A great teacher gift.", "custom-desk-plate"],
    magnets: ["magnets", "Magnets", "Name magnets", "For the fridge, a locker or the whiteboard. Singles or sets of 4.", "custom-name-magnet"],
    "bag-tags": ["bag-tags", "Bag tags", "Bag tags", "Flexible name tags for school bags, luggage and sports gear.", "custom-bag-tag"],
    bumpers: ["bumpers", "Bottle Bumperz", "Bottle Bumperz", "Name boots for Yeti, Stanley and Owala bottles.", "custom-bottle-bumper"],
    letters: ["letters", "Wall letters", "Wall letters", "Puffy 3D letters that spell out any name on the wall.", "custom-wall-letters"],
    initials: ["initials", "Big initials", "Big initials", "One big letter or number with their name across it.", "custom-initial"],
    beads: ["beads", "Garlands", "Name bead garlands", "Giant 3D-printed beads on cotton rope, spelling their name.", "custom-name-bead-garland"],
  };
  const md = (() => { const d = new Date(); return (d.getMonth() + 1) * 100 + d.getDate(); })();
  const XMAS = md >= 1101 && md <= 1224;      // as the store: Christmas first from 1 November to 24 December
  const ORDER = XMAS ? ["ornaments", "beads", "deskplates", "magnets", "bag-tags", "bumpers", "letters", "initials"]
    : ["bag-tags", "bumpers", "magnets", "letters", "beads", "initials", "deskplates", "ornaments"];
  // every folder with a page of its own (for the way back to the front page)
  // cookies: coming soon (2026-12-06), in the menu but not in the lists that link to things on sale
  const FOLDERS = [...ORDER, "hardware", "cookies"];
  const here = FOLDERS.find(f => location.pathname.includes("/" + f + "/")) || "";
  const root = here ? "../" : "";
  const home = root + "index.html";
  // ready-made things aren't on this site (the user, 2026-12-01): the menu links to them on the store
  const READY = "https://your3d.com.au/collections/ready-made";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  window.RT3D_SITE = { TOOLS, ORDER, XMAS, root };

  // ---- the top bar and its sheet ----
  const nav = document.createElement("nav");
  nav.className = "rt3d-nav"; nav.setAttribute("aria-label", "Your 3D Designer");
  nav.innerHTML = `<a class="logo" href="${home}" aria-label="Your 3D Designer home">Your<span>3D</span></a>` +
    `<button class="pill menu" type="button" aria-haspopup="dialog" aria-controls="rt3dMenu" data-rt3d-menu><span class="w">Personalise it</span><span class="n">Shop</span> <span aria-hidden="true">▾</span></button>` +
    `<a class="pill grp" href="${home}#made-to-size">Made to size</a>` +
    `<a class="pill grp" href="${READY}" rel="noopener">Ready-made gifts ↗</a>` +
    `<a class="pill cart" href="${home}#how">How to order</a>`;
  document.body.prepend(nav);
  const sheet = document.createElement("dialog");
  sheet.className = "rt3d-menu"; sheet.id = "rt3dMenu"; sheet.setAttribute("aria-labelledby", "rt3dMenuTitle");
  sheet.innerHTML = `<div class="head"><b id="rt3dMenuTitle">Shop</b><button type="button" class="x" data-rt3d-menu-close aria-label="Close">×</button></div>` +
    `<a class="readylink${here === "hardware" ? " on" : ""}" href="${home}#made-to-size"><b>Made to size</b><small>Vent grilles and cable pass-throughs printed to fit your exact hole.</small></a>` +
    `<a class="readylink" href="${READY}" rel="noopener"><b>Ready-made gifts ↗</b><small>No designing needed: Christmas characters, elf props, stands and more, on our main site.</small></a>` +
    `<b class="ttl rt3d-menu-sub">Personalise it</b><p class="lead">Type their name, pick the colours, see it in 3D. Copy your code into our Marketplace chat and pay cash when you collect in Perth.</p>` +
    `<ul class="tools">` + ORDER.map(id => { const t = TOOLS[id];
      return `<li><a href="${root}${id}/"${id === here ? ' aria-current="page"' : ""}><img src="${root}img/art/icon-${t[0]}.svg" alt="" width="44" height="44" loading="lazy"><span><b>${t[2]}</b><small>${t[3]}</small></span><em data-price="${t[4]}"></em></a></li>`; }).join("") +
    `<li><a href="${root}cookies/"${here === "cookies" ? ' aria-current="page"' : ""}><img src="${root}img/art/icon-cookies.svg" alt="" width="44" height="44" loading="lazy"><span><b>Cookie cutters</b><small>Their name, a shape or your logo, with a stamp to match.</small></span><em>coming soon</em></a></li>` +
    `</ul>` +
    `<div class="help"><b>Help</b><a href="${home}#how">How to order: cash on pickup in Perth</a><a href="https://your3d.com.au/" rel="noopener">Want it posted? Order at your3d.com.au</a></div>`;
  nav.after(sheet);
  const style = document.createElement("style");
  style.textContent = `.rt3d-nav button.pill.menu{display:inline-flex;align-items:center;gap:3px}
.rt3d-nav a.pill.grp{flex:none;font-weight:700;color:var(--muted,#56627a);text-decoration:none;padding:5px 11px;border-radius:999px;transition:background .2s,color .2s}
.rt3d-nav a.pill.grp:hover{background:#eef5fd;color:var(--blue,#1c68c4)}
.rt3d-nav .pill.menu .n{display:none}
.rt3d-menu .rt3d-menu-sub{display:block;margin:16px 0 0;font:700 17px/1.2 "Fredoka",system-ui,sans-serif}
.rt3d-menu .readylink + .rt3d-menu-sub{margin-top:18px}
@media (max-width:860px){ .rt3d-nav a.pill.grp{display:none} .rt3d-nav .pill.menu .w{display:none} .rt3d-nav .pill.menu .n{display:inline} }
.cash-steps{display:grid;gap:6px;margin:12px 0 4px;padding:0;list-style:none;counter-reset:c}
.cash-steps li{counter-increment:c;display:flex;align-items:center;gap:10px;font-weight:700;font-size:14.5px}
.cash-steps li::before{content:counter(c);flex:none;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--blue,#1c68c4);color:#fff;font-size:13px}`;
  document.head.append(style);
  const open = () => { if (sheet.showModal) sheet.showModal(); else sheet.setAttribute("open", ""); document.documentElement.classList.add("rt3d-menu-open"); };
  const shut = () => { if (sheet.close) sheet.close(); else sheet.removeAttribute("open"); };
  sheet.addEventListener("close", () => document.documentElement.classList.remove("rt3d-menu-open"));
  nav.querySelector("[data-rt3d-menu]").addEventListener("click", open);
  sheet.querySelector("[data-rt3d-menu-close]").addEventListener("click", shut);
  sheet.addEventListener("click", e => { if (e.target === sheet || e.target.closest("a")) shut(); });
  // from-prices (the live store's, written into shop.json when the site was published)
  fetch(root + "shop.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null).then(d => {
    if (!d || !d.prices) return;
    document.querySelectorAll("[data-price]").forEach(e => { const p = d.prices[e.dataset.price]; if (p) e.textContent = "from $" + p; });
  }).catch(() => {});

  if (!here) return;

  // ---- ordering here: paste the code into our Marketplace chat, pay cash when collecting in Perth ----
  const codeDlg = document.getElementById("codeDlg"), nameDlg = document.getElementById("nameDlg");
  if (nameDlg) {
    const hint = nameDlg.querySelector("p.hint"); if (hint) hint.textContent = "Your name as it shows on Facebook, so we can match your design to your Marketplace chat.";
    const inp = document.getElementById("orderName"); if (inp) inp.placeholder = "e.g. Sarah J";
    const err = document.getElementById("nameErr");
    if (err) new MutationObserver(() => { if (/eBay/i.test(err.textContent)) err.textContent = "Please add your name."; }).observe(err, { childList: true, characterData: true, subtree: true });
  }
  if (codeDlg) {
    const hint = codeDlg.querySelector("p.hint");
    if (hint) hint.innerHTML = window.RT3D_SAMPLER
      // a designer that's coming soon (site-build.mjs SOON, 2026-12-06): no ordering yet, but they can keep their design
      ? "<b>Coming soon:</b> we're not taking orders for these just yet. Copy this code and send it to <b>our Facebook Marketplace chat</b>, and we'll let you know the day we can print it. Your design stays exactly as you made it."
      : "Copy this code and paste it into <b>our Facebook Marketplace chat</b>. We'll reply with the total and when it's ready, and you <b>pay cash when you collect in Perth</b>. We print exactly this design.";
    const code = codeDlg.querySelector(".code");
    if (code && !codeDlg.querySelector(".cash-steps") && !window.RT3D_SAMPLER) {
      const ol = document.createElement("ol"); ol.className = "cash-steps";
      ol.innerHTML = "<li>Copy your code</li><li>Paste it in our Facebook Marketplace chat</li><li>Pay cash when you collect in Perth</li>";
      code.after(ol);
    }
    // no eBay here: its buttons stay hidden (ebay.js is empty), and any line about it goes
    // (only lines of words: a row of buttons holds the hidden "Order on eBay" and must stay)
    codeDlg.querySelectorAll("p, div").forEach(e => { if (!e.querySelector("p, div, button, a") && /eBay/.test(e.textContent) && e !== hint) e.hidden = true; });
    const copyBtn = document.getElementById("copyCode"); if (copyBtn) copyBtn.classList.add("primary");
  }

  // ---- more you can make yours ----
  const others = ORDER.filter(id => id !== here);
  const more = document.createElement("section");
  more.className = "rt3d-more";
  more.innerHTML = `<h2>More you can make yours</h2><p>Same idea, same easy design code. Put them all in one Marketplace chat and pay for everything when you collect.</p><div class="list">` +
    others.map(id => { const t = TOOLS[id]; return `<a href="../${id}/"><img src="../img/art/${t[0]}.svg" alt="" loading="lazy"><span><b>${esc(t[2])}</b><small>${esc(t[3])}</small><em>Design yours →</em></span></a>`; }).join("") + `</div>`;
  const main = document.querySelector("main");
  if (main) main.after(more);
})();
