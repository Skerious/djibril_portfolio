/* Illustrations animées des écrans de mission.
   Chaque illustration est une fonction (élément) -> { play(), stop() }. Elles tournent en boucle quand elles sont visibles. */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const C = { cyan: "#3fe0ff", orange: "#ff8a3d", green: "#43e09a", red: "#ff5d6c", ink: "#eaf2ff", mut: "#a8b6d4", dim: "#6f7fa3", line: "rgba(120,190,255,.35)", panel: "#0f1d38", deep: "#08101f" };

  const svg = (w, h, inner) => `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img">${inner}</svg>`;
  const wait = ms => new Promise(r => setTimeout(r, reduce ? 0 : ms));
  // boucle : exécute run(ctx) tant que l'illustration est active
  function loop(el, build, run) {
    let alive = false, token = 0;
    build(el);
    return {
      async play() { if (alive) return; alive = true; const t = ++token; while (alive && t === token) { build(el); await run(el, () => alive && t === token); await wait(1200); } },
      stop() { alive = false; token++; }
    };
  }
  const q = (el, s) => el.querySelector(s), qa = (el, s) => [...el.querySelectorAll(s)];
  const show = (n, on = true) => { if (n) n.style.opacity = on ? 1 : 0; };
  const move = (n, from, to, ms) => n.animate([{ transform: `translate(${from[0]}px,${from[1]}px)` }, { transform: `translate(${to[0]}px,${to[1]}px)` }], { duration: reduce ? 1 : ms, easing: "cubic-bezier(.45,0,.2,1)", fill: "forwards" }).finished;
  const label = (x, y, t, c = C.ink, size = 13, anchor = "middle", extra = "") => `<text x="${x}" y="${y}" fill="${c}" font-size="${size}" font-family="Chakra Petch,sans-serif" font-weight="600" text-anchor="${anchor}" letter-spacing=".04em" ${extra}>${t}</text>`;
  const mono = (x, y, t, c = C.mut, size = 11, anchor = "start") => `<text x="${x}" y="${y}" fill="${c}" font-size="${size}" font-family="JetBrains Mono,monospace" text-anchor="${anchor}">${t}</text>`;
  const box = (x, y, w, h, stroke = C.line, fill = C.panel, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${fill}" stroke="${stroke}" stroke-width="1.5" ${extra}/>`;

  const V = {};

  /* ---------- DHCP ---------- */
  const PCS = [[70, 250], [190, 270], [330, 270], [450, 250]];
  V.topo = el => loop(el, el => {
    el.innerHTML = svg(520, 320, `
      <g class="srv" opacity="0">${box(220, 24, 80, 64, C.cyan)}${label(260, 50, "SERVEUR", C.cyan, 12)}${mono(260, 70, "dhcpd", C.mut, 11, "middle")}</g>
      <g class="sw" opacity="0">${box(215, 140, 90, 30, C.line)}${label(260, 160, "RÉSEAU", C.mut, 11)}</g>
      <line class="ln0" x1="260" y1="88" x2="260" y2="140" stroke="${C.cyan}" stroke-width="2" opacity="0"/>
      ${PCS.map(([x, y], i) => `<line class="ln${i + 1}" x1="260" y1="170" x2="${x}" y2="${y - 22}" stroke="${C.line}" stroke-width="2" opacity="0"/>
        <g class="pc${i}" opacity="0">${box(x - 34, y - 22, 68, 44)}${label(x, y + 2, "PC " + (i + 1), C.ink, 12)}<text class="ip${i}" x="${x}" y="${y + 38}" fill="${C.dim}" font-size="11" font-family="JetBrains Mono" text-anchor="middle">pas d'IP</text></g>`).join("")}
      ${label(260, 312, "Réseau simulé avec Netkit", C.dim, 11)}`);
  }, async (el, ok) => {
    for (const s of [".srv", ".ln0", ".sw", ".ln1", ".pc0", ".ln2", ".pc1", ".ln3", ".pc2", ".ln4", ".pc3"]) { if (!ok()) return; q(el, s).style.transition = "opacity .4s"; show(q(el, s)); await wait(220); }
    await wait(1600);
  });

  V.dora = el => loop(el, el => {
    el.innerHTML = svg(520, 340, `
      ${box(210, 20, 100, 54, C.cyan)}${label(260, 44, "SERVEUR", C.cyan, 12)}${mono(260, 62, "dhcpd", C.mut, 11, "middle")}
      ${PCS.map(([x, y], i) => `${box(x - 34, y - 22, 68, 44)}${label(x, y + 3, "PC " + (i + 1), C.ink, 12)}<text class="ip${i}" x="${x}" y="${y + 38}" fill="${C.dim}" font-size="11" font-family="JetBrains Mono" text-anchor="middle">0.0.0.0</text>`).join("")}
      <g class="pkts"></g>
      <g transform="translate(14 112)">${["DISCOVER", "OFFER", "REQUEST", "ACK"].map((t, i) => `<g class="st${i}" opacity=".3">${box(i * 124, 0, 116, 28, C.line, C.deep)}${label(i * 124 + 58, 19, (i + 1) + ". " + t, C.ink, 12)}</g>`).join("")}</g>`);
  }, async (el, ok) => {
    const g = q(el, ".pkts");
    const packet = (txt, col) => { const p = document.createElementNS(NS, "g"); p.innerHTML = `<rect x="-38" y="-11" width="76" height="22" rx="11" fill="${col}"/><text y="4" fill="#06101d" font-size="10" font-weight="700" font-family="Chakra Petch" text-anchor="middle">${txt}</text>`; g.appendChild(p); return p; };
    const step = i => qa(el, "[class^=st]").forEach((s, k) => { s.style.transition = "opacity .3s"; s.style.opacity = k === i ? 1 : .3; });
    for (let i = 0; i < 4 && ok(); i++) {
      const [x, y] = PCS[i], top = [260, 82], bottom = [x, y - 30];
      step(0); const d = packet("DISCOVER", C.mut); await move(d, bottom, top, 700); d.remove(); if (!ok()) return;
      step(1); const o = packet("OFFER", C.cyan); await move(o, top, bottom, 700); o.remove(); if (!ok()) return;
      step(2); const r = packet("REQUEST", C.orange); await move(r, bottom, top, 700); r.remove(); if (!ok()) return;
      step(3); const a = packet("ACK", C.green); await move(a, top, bottom, 700); a.remove();
      const ip = q(el, ".ip" + i); ip.textContent = "10.0.0." + (10 + i); ip.setAttribute("fill", C.green);
    }
    step(-1); await wait(1400);
  });

  V.wireshark = el => loop(el, el => {
    el.innerHTML = `<div class="ws"><div class="ws-row ws-h"><span>N°</span><span>Source</span><span>Destination</span><span>Proto</span><span>Info</span></div><div class="ws-body"></div></div>`;
  }, async (el, ok) => {
    const rows = [["1", "0.0.0.0", "255.255.255.255", "DHCP", "DHCP Discover"], ["2", "10.0.0.1", "255.255.255.255", "DHCP", "DHCP Offer"], ["3", "0.0.0.0", "255.255.255.255", "DHCP", "DHCP Request"], ["4", "10.0.0.1", "255.255.255.255", "DHCP", "DHCP ACK"]];
    const body = q(el, ".ws-body");
    for (const r of rows) { if (!ok()) return; const d = document.createElement("div"); d.className = "ws-row"; d.innerHTML = r.map(c => `<span>${c}</span>`).join(""); body.appendChild(d); d.animate([{ opacity: 0, transform: "translateX(-12px)" }, { opacity: 1, transform: "none" }], { duration: 300, fill: "forwards" }); await wait(650); }
    await wait(500); qa(el, ".ws-row:not(.ws-h)")[3]?.classList.add("sel"); await wait(1800);
  });

  V.lease = el => loop(el, el => {
    el.innerHTML = svg(520, 220, `
      ${label(20, 36, "PC 1 · adresse attribuée par le serveur", C.ink, 13, "start")}
      ${box(20, 52, 480, 22, C.line, C.deep)}<rect class="bar" x="21" y="53" width="0" height="20" fill="${C.cyan}" opacity=".85"/>
      <line x1="260" y1="46" x2="260" y2="80" stroke="${C.orange}" stroke-dasharray="3 3"/>${mono(264, 94, "50 % : renouvellement du bail", C.orange)}
      <text class="ren" x="20" y="118" fill="${C.green}" font-size="12" font-family="JetBrains Mono" opacity="0">REQUEST → ACK : bail prolongé</text>
      ${label(20, 162, "PC 4 · adresse IP fixe réservée", C.ink, 13, "start")}
      ${box(20, 176, 480, 22, C.green, C.deep)}${mono(30, 191, "10.0.0.13 (réservation fixe)", C.green)}`);
  }, async (el, ok) => {
    const b = q(el, ".bar"), ren = q(el, ".ren");
    for (let k = 0; k < 2 && ok(); k++) {
      await b.animate([{ width: "0px" }, { width: "239px" }], { duration: 1600, fill: "forwards", easing: "linear" }).finished; if (!ok()) return;
      ren.style.transition = "opacity .3s"; ren.style.opacity = 1; await wait(900); ren.style.opacity = 0;
    }
  });

  /* ---------- Centre médical ---------- */
  V.roles = el => loop(el, el => {
    const card = (x, title, col, items) => `${box(x, 14, 228, 230, col)}${label(x + 114, 44, title, col, 15)}${items.map((t, i) => `<g class="it" opacity=".15" transform="translate(${x + 18} ${76 + i * 34})"><rect width="18" height="18" rx="3" fill="none" stroke="${t[1] ? C.green : C.dim}"/>${t[1] ? `<path d="M4 9 l4 4 l7 -8" fill="none" stroke="${C.green}" stroke-width="2.5"/>` : `<path d="M5 5 l8 8 M13 5 l-8 8" stroke="${C.dim}" stroke-width="2"/>`}${label(28, 14, t[0], t[1] ? C.ink : C.dim, 12.5, "start")}</g>`).join("")}`;
    el.innerHTML = svg(500, 258, card(10, "AGENT", C.cyan, [["Admettre un patient", 1], ["Déposer un bien", 1], ["Restituer un bien", 1], ["Valider l'inventaire", 0], ["Lire le journal d'audit", 0]]) +
      card(262, "RESPONSABLE", C.orange, [["Admettre un patient", 1], ["Déposer un bien", 1], ["Restituer un bien", 1], ["Valider l'inventaire", 1], ["Lire le journal d'audit", 1]]));
  }, async (el, ok) => { for (const n of qa(el, ".it")) { if (!ok()) return; n.style.transition = "opacity .3s"; n.style.opacity = 1; await wait(160); } await wait(2200); });

  V.auth = el => loop(el, el => {
    el.innerHTML = svg(520, 230, `
      ${box(10, 80, 110, 60)}${label(65, 106, "NAVIGATEUR", C.ink, 11)}${mono(65, 124, "login + mdp", C.mut, 10, "middle")}
      ${box(200, 60, 130, 100, C.cyan)}${label(265, 84, "PHP 8", C.cyan, 12)}${mono(265, 104, "prepare()", C.mut, 10, "middle")}${mono(265, 120, "password_verify()", C.mut, 10, "middle")}${mono(265, 136, "session + rôle", C.mut, 10, "middle")}
      ${box(400, 80, 110, 60)}${label(455, 106, "POSTGRESQL", C.ink, 11)}${mono(455, 124, "mdp_hash", C.mut, 10, "middle")}
      <path d="M120 110 H200 M330 110 H400" stroke="${C.line}" stroke-width="2" stroke-dasharray="5 4"/>
      <g class="tok"><circle r="9" fill="${C.orange}"/></g>
      <text class="hash" x="455" y="170" fill="${C.green}" font-size="10" font-family="JetBrains Mono" text-anchor="middle" opacity="0">$2y$10$Qe7…bcrypt</text>
      <text class="res" x="260" y="200" fill="${C.green}" font-size="14" font-family="Chakra Petch" font-weight="700" text-anchor="middle" opacity="0">CONNECTÉ · RÔLE RESPONSABLE</text>`);
  }, async (el, ok) => {
    const t = q(el, ".tok");
    await move(t, [120, 110], [200, 110], 600); if (!ok()) return;
    await move(t, [200, 110], [330, 110], 700); await move(t, [330, 110], [400, 110], 500); if (!ok()) return;
    q(el, ".hash").style.opacity = 1; await wait(700);
    await move(t, [400, 110], [265, 110], 700); if (!ok()) return;
    t.querySelector("circle").setAttribute("fill", C.green); await move(t, [265, 110], [120, 110], 600);
    q(el, ".res").style.opacity = 1; await wait(1800);
  });

  V.inject = el => loop(el, el => {
    el.innerHTML = `<div class="inj">
      <div class="inj-field"><span class="inj-l">Identifiant saisi</span><code class="inj-in"></code></div>
      <div class="inj-cols">
        <div class="inj-col bad"><b>Sans protection</b><code class="inj-sql1">SELECT … WHERE login = '<i></i>'</code><span class="inj-r1"></span></div>
        <div class="inj-col good"><b>Avec requête préparée</b><code>SELECT … WHERE login = :login</code><code class="inj-p">:login = "<i></i>"</code><span class="inj-r2"></span></div>
      </div></div>`;
  }, async (el, ok) => {
    const txt = "' OR '1'='1' --", inp = q(el, ".inj-in");
    for (let i = 1; i <= txt.length && ok(); i++) { inp.textContent = txt.slice(0, i); await wait(70); }
    await wait(400); if (!ok()) return;
    q(el, ".inj-sql1 i").textContent = txt; await wait(500);
    const r1 = q(el, ".inj-r1"); r1.textContent = "⚠ La condition est toujours vraie : connexion sans mot de passe"; r1.className = "inj-r1 on"; await wait(900); if (!ok()) return;
    q(el, ".inj-p i").textContent = txt; await wait(500);
    const r2 = q(el, ".inj-r2"); r2.textContent = "✓ Traité comme du texte : aucun compte trouvé, accès refusé"; r2.className = "inj-r2 on"; await wait(2400);
  });

  V.tx = el => loop(el, el => {
    el.innerHTML = svg(520, 250, `
      ${label(110, 26, "AGENT A", C.cyan, 13)}${label(410, 26, "AGENT B", C.orange, 13)}
      ${box(205, 96, 110, 66, C.line, C.deep)}${label(260, 120, "BIEN N° 42", C.ink, 12)}<text class="st" x="260" y="142" fill="${C.mut}" font-size="11" font-family="JetBrains Mono" text-anchor="middle">déposé</text>
      <g class="lock" opacity="0" transform="translate(300 84)"><rect width="22" height="18" y="8" rx="2" fill="${C.orange}"/><path d="M4 8 v-4 a7 7 0 0 1 14 0 v4" fill="none" stroke="${C.orange}" stroke-width="3"/></g>
      ${["BEGIN", "SELECT … FOR UPDATE", "UPDATE : restitué", "COMMIT"].map((t, i) => `<text class="a${i}" x="20" y="${70 + i * 34}" fill="${C.cyan}" font-size="11" font-family="JetBrains Mono" opacity=".15">${t}</text>`).join("")}
      ${["BEGIN", "SELECT … FOR UPDATE", "… en attente du verrou", "lit « restitué » : refus"].map((t, i) => `<text class="b${i}" x="500" y="${70 + i * 34}" fill="${i === 2 ? C.mut : C.orange}" font-size="11" font-family="JetBrains Mono" text-anchor="end" opacity=".15">${t}</text>`).join("")}
      ${label(260, 236, "Un seul agent peut modifier le bien à la fois", C.dim, 12)}`);
  }, async (el, ok) => {
    const on = s => { const n = q(el, s); n.style.transition = "opacity .3s"; n.style.opacity = 1; };
    on(".a0"); await wait(400); on(".b0"); await wait(500); on(".a1"); on(".lock"); await wait(600); if (!ok()) return;
    on(".b1"); await wait(300); on(".b2"); await wait(900); on(".a2"); q(el, ".st").textContent = "restitué"; q(el, ".st").setAttribute("fill", C.green); await wait(600); if (!ok()) return;
    on(".a3"); q(el, ".lock").style.opacity = 0; await wait(500); on(".b3"); await wait(2200);
  });

  /* ---------- Site UNESCO ---------- */
  V.figma = el => loop(el, el => {
    el.innerHTML = svg(520, 260, `
      ${box(14, 14, 230, 232, C.line, C.deep)}${label(129, 34, "MAQUETTE FIGMA", C.dim, 11)}
      ${[[30, 46, 198, 30], [30, 86, 120, 70], [158, 86, 70, 70], [30, 166, 198, 14], [30, 186, 160, 10], [30, 202, 180, 10], [30, 222, 90, 14]].map(([x, y, w, h], i) => `<rect class="wf" x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="none" stroke="${C.mut}" stroke-dasharray="4 3" opacity="0"/>`).join("")}
      <path d="M252 130 H272" stroke="${C.orange}" stroke-width="2"/><path d="M268 124 l8 6 -8 6" fill="none" stroke="${C.orange}" stroke-width="2"/>
      ${box(280, 14, 226, 232, C.cyan, C.panel)}${label(393, 34, "PAGE INTÉGRÉE", C.cyan, 11)}
      ${[[294, 46, 198, 30, "#16325c"], [294, 86, 120, 70, "#1d4f7a"], [422, 86, 70, 70, "#12305a"], [294, 166, 198, 14, C.ink], [294, 186, 160, 10, C.mut], [294, 202, 180, 10, C.mut], [294, 222, 90, 14, C.orange]].map(([x, y, w, h, f]) => `<rect class="bk" x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${f}" opacity="0"/>`).join("")}
      <path class="wall" d="M300 140 L330 118 L360 132 L392 108 L412 124" fill="none" stroke="${C.cyan}" stroke-width="5" opacity="0"/>`);
  }, async (el, ok) => {
    for (const n of qa(el, ".wf")) { if (!ok()) return; n.style.transition = "opacity .3s"; n.style.opacity = 1; await wait(150); }
    await wait(300);
    for (const n of [...qa(el, ".bk"), q(el, ".wall")]) { if (!ok()) return; n.style.transition = "opacity .35s"; n.style.opacity = 1; await wait(170); }
    await wait(2000);
  });

  V.responsive = el => loop(el, el => {
    el.innerHTML = `<div class="rsp"><div class="rsp-frame"><div class="rsp-nav"></div><div class="rsp-grid"><i></i><i></i><i></i></div><div class="rsp-txt"><i></i><i></i><i></i></div></div><span class="rsp-w">1280 px</span></div>`;
  }, async (el, ok) => {
    const f = q(el, ".rsp-frame"), w = q(el, ".rsp-w");
    for (const [px, pc] of [[1280, 100], [768, 62], [375, 34], [1280, 100]]) { if (!ok()) return; f.style.width = pc + "%"; f.classList.toggle("narrow", px < 800); w.textContent = px + " px"; await wait(1300); }
  });

  V.a11y = el => loop(el, el => {
    const items = ["Contrastes de couleurs suffisants", "Texte alternatif sur chaque image", "Navigation complète au clavier", "Titres hiérarchisés (h1, h2, h3)", "Langue de la page déclarée"];
    el.innerHTML = `<ul class="chk">${items.map(t => `<li><span class="b"></span>${t}</li>`).join("")}</ul>`;
  }, async (el, ok) => { for (const li of qa(el, "li")) { if (!ok()) return; li.classList.add("ok"); await wait(450); } await wait(2000); });

  /* ---------- Base de données (exemple illustratif de la démarche) ---------- */
  V.mcd = el => loop(el, el => {
    el.innerHTML = svg(520, 200, `
      <g class="e1" opacity="0">${box(20, 60, 130, 80, C.cyan)}${label(85, 84, "CLIENT", C.cyan, 13)}${mono(32, 106, "id_client", C.ink)}${mono(32, 124, "nom", C.mut)}</g>
      <g class="as" opacity="0"><ellipse cx="260" cy="100" rx="58" ry="30" fill="${C.deep}" stroke="${C.orange}" stroke-width="1.5"/>${label(260, 105, "PASSE", C.orange, 12)}
        ${mono(168, 92, "0,n", C.mut)}${mono(330, 92, "1,1", C.mut)}</g>
      <path class="l1" d="M150 100 H202 M318 100 H370" stroke="${C.line}" stroke-width="2" opacity="0"/>
      <g class="e2" opacity="0">${box(370, 60, 130, 80, C.cyan)}${label(435, 84, "COMMANDE", C.cyan, 13)}${mono(382, 106, "id_commande", C.ink)}${mono(382, 124, "date", C.mut)}</g>
      ${label(260, 186, "Exemple pour illustrer la démarche", C.dim, 11)}`);
  }, async (el, ok) => { for (const s of [".e1", ".e2", ".l1", ".as"]) { if (!ok()) return; const n = q(el, s); n.style.transition = "opacity .4s"; n.style.opacity = 1; await wait(450); } await wait(2200); });

  V.mld = el => loop(el, el => {
    el.innerHTML = svg(520, 210, `
      ${box(20, 30, 200, 130, C.cyan)}${label(120, 54, "client", C.cyan, 13)}${mono(34, 80, "🔑 id_client  PK", C.ink)}${mono(34, 102, "   nom  NOT NULL", C.mut)}
      ${box(300, 30, 200, 150, C.cyan)}${label(400, 54, "commande", C.cyan, 13)}${mono(314, 80, "🔑 id_commande  PK", C.ink)}${mono(314, 102, "   date", C.mut)}
      <g class="fk" opacity="0">${mono(314, 124, "🔗 id_client  FK", C.orange)}<path d="M220 80 C260 80 260 120 300 120" fill="none" stroke="${C.orange}" stroke-width="2"/><circle cx="300" cy="120" r="4" fill="${C.orange}"/></g>
      <g class="ck" opacity="0">${mono(314, 146, "   CHECK, NOT NULL", C.green)}</g>
      ${label(260, 200, "La relation devient une clé étrangère", C.dim, 11)}`);
  }, async (el, ok) => { await wait(500); for (const s of [".fk", ".ck"]) { if (!ok()) return; const n = q(el, s); n.style.transition = "opacity .4s"; n.style.opacity = 1; await wait(800); } await wait(2000); });

  V.join = el => loop(el, el => {
    el.innerHTML = `<div class="jn"><table><caption>client</caption><tr><th>id</th><th>nom</th></tr><tr data-k="1"><td>1</td><td>Ali</td></tr><tr data-k="2"><td>2</td><td>Lina</td></tr></table>
      <table><caption>commande</caption><tr><th>id</th><th>id_client</th></tr><tr data-k="1"><td>10</td><td>1</td></tr><tr data-k="2"><td>11</td><td>2</td></tr><tr data-k="1"><td>12</td><td>1</td></tr></table>
      <table class="res"><caption>résultat</caption><tr><th>nom</th><th>nb</th></tr></table></div><code class="jn-q">SELECT nom, COUNT(*) FROM client JOIN commande USING (id_client) GROUP BY nom</code>`;
  }, async (el, ok) => {
    const res = q(el, ".res");
    for (const [k, nom, nb] of [["1", "Ali", 2], ["2", "Lina", 1]]) {
      if (!ok()) return;
      qa(el, `tr[data-k="${k}"]`).forEach(r => r.classList.add("hl")); await wait(900);
      const tr = document.createElement("tr"); tr.innerHTML = `<td>${nom}</td><td>${nb}</td>`; res.appendChild(tr); tr.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
      await wait(500); qa(el, "tr.hl").forEach(r => r.classList.remove("hl"));
    }
    await wait(2000);
  });

  /* ---------- Wall Is You ---------- */
  // mini plateau : la salle centrale pivote et ouvre le chemin
  V.rotate = (el, base) => loop(el, el => {
    el.innerHTML = `<div class="rot"><div class="rot-grid">${["0110", "0101", "0011", "1010", "1010", "1010", "1100", "0101", "1001"].map((c, i) => `<div class="rot-c" data-i="${i}" style="background-image:url('${base}salles/salle_${c}.png')"></div>`).join("")}
      <img class="rot-h" src="${base}aventurier.png" alt=""><img class="rot-d" src="${base}dragon.png" alt=""></div><p class="rot-t">Le chemin est fermé…</p></div>`;
    q(el, '[data-i="4"]').style.backgroundImage = `url('${base}salles/salle_0101.png')`;
  }, async (el, ok) => {
    await wait(900); if (!ok()) return;
    const c = q(el, '[data-i="4"]');
    await c.animate([{ transform: "rotate(0)" }, { transform: "rotate(90deg)" }], { duration: 400, easing: "cubic-bezier(.2,.8,.2,1)" }).finished;
    c.style.backgroundImage = c.style.backgroundImage.replace("0101", "1010");
    q(el, ".rot-t").textContent = "Un clic : la salle pivote, le chemin s'ouvre."; el.querySelector(".rot").classList.add("open");
    await wait(2200);
  });

  // parcours en largeur : la vague d'exploration puis le chemin retenu
  V.bfs = el => loop(el, el => {
    const N = 6; let h = "";
    for (let i = 0; i < N * N; i++) h += `<i data-i="${i}"></i>`;
    el.innerHTML = `<div class="bfs" style="--n:${N}">${h}</div><p class="bfs-t">Exploration en largeur depuis l'aventurier…</p>`;
  }, async (el, ok) => {
    const N = 6, walls = new Set([7, 8, 9, 15, 20, 21, 22, 26, 31]), start = 0, goal = 35;
    const cell = i => q(el, `[data-i="${i}"]`);
    walls.forEach(w => cell(w).className = "w"); cell(start).className = "s"; cell(goal).className = "g";
    const prev = { [start]: -1 }; let frontier = [start];
    while (frontier.length && ok()) {
      const next = [];
      for (const c of frontier) { const r = Math.floor(c / N), k = c % N;
        for (const [dr, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const R = r + dr, K = k + dk, n = R * N + K;
          if (R < 0 || K < 0 || R >= N || K >= N || walls.has(n) || n in prev) continue; prev[n] = c; next.push(n); } }
      next.forEach(n => { if (n !== goal) cell(n).className = "v"; });
      frontier = next; await wait(260);
      if (goal in prev) break;
    }
    if (!ok()) return;
    for (let c = prev[goal]; c > 0; c = prev[c]) { cell(c).className = "p"; await wait(90); }
    q(el, ".bfs-t").textContent = "Chemin le plus court trouvé : l'aventurier le suit.";
    await wait(2200);
  });

  V.combat = (el, base) => loop(el, el => {
    el.innerHTML = `<div class="cbt"><div class="cbt-h"><img src="${base}aventurier.png" alt=""><b>Niv <span class="lv">1</span></b></div>
      <div class="cbt-ds">${[1, 2, 3].map(l => `<div class="cbt-d" data-l="${l}"><img src="${base}dragon.png" alt=""><b>Niv ${l}</b></div>`).join("")}</div><p class="cbt-t">Il affronte d'abord le dragon le plus fort qu'il peut atteindre…</p></div>`;
  }, async (el, ok) => {
    const lv = q(el, ".lv"), t = q(el, ".cbt-t");
    for (const l of [1, 2, 3]) {
      if (!ok()) return; const d = q(el, `[data-l="${l}"]`); d.classList.add("fight"); await wait(700);
      d.classList.add("down"); lv.textContent = l + 1; t.textContent = `Niveau ${l} ≥ dragon ${l} : victoire, l'aventurier passe niveau ${l + 1}.`; await wait(900);
    }
    t.textContent = "Tous les dragons sont vaincus : victoire !"; await wait(2000);
  });

  V.score = el => loop(el, el => {
    el.innerHTML = `<div class="scr"><div class="scr-rows"></div><div class="scr-tot">Score : <b>0</b></div></div>`;
  }, async (el, ok) => {
    const rows = [["Score de départ", 1000], ["7 tours × −10", -70], ["4 rotations × −5", -20], ["19 secondes × −2", -38], ["1 trésor × +100", 100], ["Victoire", 500], ["Moins de 60 s", 200], ["Moins de 10 tours", 150]];
    const box = q(el, ".scr-rows"), tot = q(el, ".scr-tot b"); let s = 0;
    for (const [l, v] of rows) { if (!ok()) return; s += v; const d = document.createElement("div"); d.innerHTML = `<span>${l}</span><b class="${v < 0 ? "neg" : "pos"}">${v > 0 ? "+" : ""}${v}</b>`; box.appendChild(d); d.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 250 }); tot.textContent = s; await wait(330); }
    await wait(2200);
  });

  window.MissionViz = V;
})();
