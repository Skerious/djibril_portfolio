/* Bug Hunter : des bugs traversent le code vers la production, il faut les écraser avant.
   Clic ou toucher sur un bug : +10 points (multiplié par le combo). Bug doré : +50. Café : ralentit tout pendant 4 s.
   3 bugs en production et la partie s'arrête. La vitesse augmente avec le temps. */
(function () {
  "use strict";
  const CODE = ["function deploy(app) {", "  if (!tests.pass()) return;", "  $stmt = $pdo->prepare($sql);", "  for (const s of salles) bfs(s);", "  SELECT nom FROM client", "  password_verify($mdp, $hash);", "  dhcpd --conf /etc/dhcp", "  git push origin main", "}"];
  function mount(root, opts = {}) {
    root.innerHTML = `<div class="bh"><canvas class="bh-cv" aria-label="Zone de jeu Bug Hunter"></canvas>
      <div class="bh-ov" data-s="menu"><div class="bh-card"><span class="bh-k">MINI-JEU</span><b class="bh-t">BUG HUNTER</b>
        <p>Des bugs foncent vers la production. Écrase-les avant qu'ils y arrivent ! Le café ralentit le temps, le bug doré rapporte gros.</p>
        <button class="btn gold bh-go" type="button">▶ Lancer la partie</button></div></div></div>`;
    const cv = root.querySelector(".bh-cv"), ctx = cv.getContext("2d"), ov = root.querySelector(".bh-ov");
    let W = 0, H = 0, dpr = 1, raf = 0, st = null, last = 0, shake = 0, flash = 0;
    const fit = () => { const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); if (!st || st.over) draw(0); };
    const ro = new ResizeObserver(fit); ro.observe(cv);

    function start() {
      st = { t: 0, score: 0, lives: 3, combo: 0, lastHit: -9, bugs: [], fx: [], slow: 0, spawn: 0, over: false, squashed: 0 };
      ov.hidden = true; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    }
    function spawn() {
      const lane = 1 + Math.floor(Math.random() * (CODE.length - 1)), y = lane * (H / CODE.length) + (H / CODE.length) / 2 - 4;
      const r = Math.random(), type = r < .07 ? "coffee" : r < .16 ? "gold" : "bug";
      const sp = (38 + st.t * 2.2) * (type === "gold" ? 1.6 : type === "coffee" ? .8 : 1) * (.8 + Math.random() * .4);
      st.bugs.push({ x: -20, y, v: Math.min(sp, 260), type, r: type === "coffee" ? 15 : W < 500 ? 15 : 13, ph: Math.random() * 6 });
    }
    function loop(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (!st.over) update(dt);
      draw(dt);
      if (!st.over || st.fx.length) raf = requestAnimationFrame(loop);
    }
    function update(dt) {
      st.t += dt; st.slow = Math.max(0, st.slow - dt);
      st.spawn -= dt; if (st.spawn <= 0) { spawn(); st.spawn = Math.max(.35, 1.3 - st.t * .018); }
      const k = st.slow > 0 ? .45 : 1, prod = W - 54;
      for (const b of st.bugs) { b.x += b.v * k * dt; b.ph += dt * 14; }
      for (const b of st.bugs.filter(b => b.x > prod)) {
        st.bugs.splice(st.bugs.indexOf(b), 1);
        if (b.type === "coffee") continue;
        st.lives--; st.combo = 0; shake = .35; flash = .3;
        if (st.lives <= 0) return end();
      }
      st.fx = st.fx.filter(f => (f.life -= dt) > 0);
      shake = Math.max(0, shake - dt); flash = Math.max(0, flash - dt);
    }
    function hit(px, py) {
      if (!st || st.over) return;
      let best = null, bd = 1e9;
      for (const b of st.bugs) { const d = Math.hypot(b.x - px, b.y - py); if (d < b.r * 2 && d < bd) { bd = d; best = b; } }
      if (!best) { st.combo = 0; return; }
      st.bugs.splice(st.bugs.indexOf(best), 1);
      if (best.type === "coffee") { st.slow = 4; st.fx.push({ x: best.x, y: best.y, life: .9, txt: "TEMPS RALENTI", col: "#ffb067" }); return; }
      st.combo = st.t - st.lastHit < 1.4 ? st.combo + 1 : 1; st.lastHit = st.t; st.squashed++;
      const pts = (best.type === "gold" ? 50 : 10) * Math.min(5, st.combo);
      st.score += pts;
      st.fx.push({ x: best.x, y: best.y, life: .8, txt: "+" + pts + (st.combo > 1 ? "  x" + Math.min(5, st.combo) : ""), col: best.type === "gold" ? "#ffd166" : "#3fe0ff", splat: true });
    }
    function end() {
      st.over = true;
      ov.dataset.s = "over"; ov.hidden = false;
      ov.innerHTML = `<div class="bh-card"><span class="bh-k">PARTIE TERMINÉE</span><b class="bh-t">${st.score} pts</b>
        <p>${st.squashed} bugs écrasés en ${Math.round(st.t)} s.</p>
        <form class="bh-form"><label for="bh-name">Ton pseudo pour le classement</label><input id="bh-name" maxlength="14" autocomplete="nickname" required placeholder="ex. Recruteur75">
        <div class="dt-actions"><button class="btn gold" type="submit">Enregistrer mon score</button><button class="btn bh-go" type="button">Rejouer</button></div></form></div>`;
      const f = ov.querySelector(".bh-form");
      f.onsubmit = e => { e.preventDefault(); const name = f.querySelector("input").value.trim(); if (!name) return; f.querySelector('[type="submit"]').disabled = true; opts.onEnd && opts.onEnd(st.score, name, Math.round(st.t)); f.querySelector('[type="submit"]').textContent = "Score enregistré ✓"; };
      opts.onGameOver && opts.onGameOver(st.score);
      setTimeout(() => ov.querySelector("input")?.focus({ preventScroll: true }), 50);
    }
    function bugShape(b) {
      ctx.save(); ctx.translate(b.x, b.y);
      if (b.type === "coffee") {
        ctx.fillStyle = "#ff8a3d"; ctx.shadowColor = "#ff8a3d"; ctx.shadowBlur = 12;
        ctx.fillRect(-9, -8, 16, 16); ctx.strokeStyle = "#ff8a3d"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(8, 0, 5, -1.4, 1.4); ctx.stroke();
        ctx.shadowBlur = 0; ctx.strokeStyle = "#ffb067"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-4, -12 + Math.sin(b.ph) * 2); ctx.lineTo(-4, -17); ctx.moveTo(2, -12 + Math.cos(b.ph) * 2); ctx.lineTo(2, -17); ctx.stroke();
        ctx.restore(); return;
      }
      const col = b.type === "gold" ? "#ffd166" : "#ff5d6c", s = b.r / 13;
      ctx.scale(s, s); ctx.strokeStyle = col; ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) { const w = Math.sin(b.ph + i) * 3; ctx.beginPath(); ctx.moveTo(i * 5, -6); ctx.lineTo(i * 5 + w, -13); ctx.moveTo(i * 5, 6); ctx.lineTo(i * 5 - w, 13); ctx.stroke(); }
      ctx.shadowColor = col; ctx.shadowBlur = 14; ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(0, 0, 11, 8, 0, 0, 7); ctx.fill();
      ctx.shadowBlur = 0; ctx.fillStyle = "#0b1426"; ctx.beginPath(); ctx.arc(9, 0, 4.5, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(11,20,38,.7)"; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(6, 0); ctx.stroke();
      ctx.restore();
    }
    function draw() {
      ctx.save();
      if (shake > 0) ctx.translate((Math.random() - .5) * 10 * shake, (Math.random() - .5) * 10 * shake);
      ctx.fillStyle = "#050912"; ctx.fillRect(-10, -10, W + 20, H + 20);
      const lh = H / CODE.length;
      ctx.font = `${Math.max(11, Math.min(15, W / 48))}px JetBrains Mono, monospace`; ctx.textBaseline = "middle";
      CODE.forEach((l, i) => { ctx.fillStyle = "rgba(111,127,163,.5)"; ctx.fillText(String(i + 1).padStart(2, " "), 8, i * lh + lh / 2); ctx.fillStyle = "rgba(168,182,212,.28)"; ctx.fillText(l, 36, i * lh + lh / 2); ctx.fillStyle = "rgba(120,190,255,.05)"; ctx.fillRect(0, (i + 1) * lh - 1, W, 1); });
      const g = ctx.createLinearGradient(W - 70, 0, W, 0); g.addColorStop(0, "rgba(255,93,108,0)"); g.addColorStop(1, "rgba(255,93,108,.35)"); ctx.fillStyle = g; ctx.fillRect(W - 70, 0, 70, H);
      ctx.save(); ctx.translate(W - 18, H / 2); ctx.rotate(-Math.PI / 2); ctx.fillStyle = "#ff5d6c"; ctx.font = "700 13px Chakra Petch, sans-serif"; ctx.textAlign = "center"; ctx.fillText("PRODUCTION", 0, 0); ctx.restore();
      if (st) {
        if (st.slow > 0) { ctx.fillStyle = "rgba(255,138,61,.07)"; ctx.fillRect(0, 0, W, H); }
        st.bugs.forEach(bugShape);
        for (const f of st.fx) {
          const a = Math.min(1, f.life * 2);
          if (f.splat) { ctx.globalAlpha = a * .7; ctx.fillStyle = f.col; for (let i = 0; i < 6; i++) { const ang = i * 1.05, d = (1 - f.life) * 30; ctx.beginPath(); ctx.arc(f.x + Math.cos(ang) * d, f.y + Math.sin(ang) * d, 2.5, 0, 7); ctx.fill(); } }
          ctx.globalAlpha = a; ctx.fillStyle = f.col; ctx.font = "700 15px Chakra Petch, sans-serif"; ctx.textAlign = "center"; ctx.fillText(f.txt, f.x, f.y - 22 - (1 - f.life) * 26); ctx.textAlign = "start"; ctx.globalAlpha = 1;
        }
        ctx.font = "700 16px Chakra Petch, sans-serif"; ctx.fillStyle = "#eaf2ff"; ctx.textAlign = "start";
        ctx.fillText("SCORE " + st.score, 36, 18);
        if (st.combo > 1) { ctx.fillStyle = "#ff8a3d"; ctx.fillText("COMBO x" + Math.min(5, st.combo), 150, 18); }
        ctx.textAlign = "end"; ctx.fillStyle = "#ff5d6c"; ctx.fillText("♥".repeat(Math.max(0, st.lives)) + "♡".repeat(3 - Math.max(0, st.lives)), W - 80, 18); ctx.textAlign = "start";
      }
      if (flash > 0) { ctx.fillStyle = `rgba(255,93,108,${flash})`; ctx.fillRect(0, 0, W, H); }
      ctx.restore();
    }
    const point = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener("pointerdown", e => { e.preventDefault(); hit(...point(e)); });
    root.addEventListener("click", e => { if (e.target.closest(".bh-go")) start(); });
    fit();
    return { destroy() { cancelAnimationFrame(raf); ro.disconnect(); root.innerHTML = ""; } };
  }
  window.BugHunter = { mount };
})();
