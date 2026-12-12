/* Wall Is You — version navigateur du projet SAE 1.01 (Djibril OUBOUZID et Ali KHALOUI).
   Les règles reprennent modele.py et interface.py : une salle = (haut, droite, bas, gauche),
   rotation horaire, intention = chemin vers le trésor sinon vers le dragon accessible de plus haut niveau,
   combat gagné si niveau aventurier >= niveau dragon, dragons qui bougent au hasard, bonus trésors. */
(function () {
  "use strict";
  const CHARS = { "╬": "1111", "╠": "1110", "╦": "0111", "╣": "1011", "╩": "1101", "╔": "0110", "╗": "0011", "╚": "1100",
    "╝": "1001", "═": "0101", "║": "1010", "╥": "0010", "╨": "1000", "╡": "0001", "╞": "0100" };
  const LEVELS = {
    "Facile": { grid: ["0100 0011 0100 0001", "0100 1100 0011 0010", "0010 0101 1101 1011", "0100 0101 0101 1001"],
      hero: [0, 0], dragons: [[3, 3, 1]], treasures: 2 },
    "Moyen": { grid: ["0100 0101 0101 0101 0011", "0010 0100 0010 0100 1010", "1100 0101 1011 0001 1010", "0110 0001 1100 0101 1001", "1100 0101 0101 0101 0001"],
      hero: [0, 0], dragons: [[2, 2, 1], [3, 4, 2]], treasures: 3 },
    "Difficile": { grid: ["1000 0010 0100 0111 0011 0010", "1010 1100 0011 1100 1001 1010", "1100 0101 0010 0011 0100 1010", "0110 0001 0010 1001 0111 1001", "1100 0111 1001 0110 1001 0010", "0100 1101 1001 1101 0100 1001"],
      hero: [0, 0], dragons: [[5, 0, 1], [4, 5, 2], [2, 3, 3], [2, 4, 4]], treasures: 5 },
    "Trésors": { chars: ["╔═╗═╗", "║╬║╬║", "╠═╬═╣", "║╬║╬║", "╚═╝═╝"], hero: [1, 1], dragons: [[2, 1, 2], [2, 3, 1]], treasures: 3 }
  };
  const rot = s => s[3] + s[0] + s[1] + s[2];            // (h,d,b,g) -> (g,h,d,b) : rotation horaire
  const key = (l, c) => l + "," + c;

  function mount(root, base) {
    base = base || "assets/";
    root.innerHTML = `
      <div class="wiy">
        <div class="wiy-bar">
          <label class="wiy-sel">Niveau <select aria-label="Choisir le niveau">${Object.keys(LEVELS).map(n => `<option>${n}</option>`).join("")}</select></label>
          <span class="wiy-stat" data-k="lvl"></span><span class="wiy-stat" data-k="turns"></span>
          <span class="wiy-stat" data-k="tres"></span><span class="wiy-stat" data-k="time"></span>
        </div>
        <div class="wiy-board-wrap"><div class="wiy-board" tabindex="0" aria-label="Plateau du donjon"></div></div>
        <p class="wiy-msg" role="status"></p>
        <div class="wiy-actions">
          <button type="button" class="wiy-btn primary" data-a="play">⚔ Jouer le tour <kbd>Espace</kbd></button>
          <button type="button" class="wiy-btn" data-a="mode" aria-pressed="false">💰 Poser un trésor</button>
          <button type="button" class="wiy-btn" data-a="reset">↺ Recommencer <kbd>R</kbd></button>
        </div>
        <p class="wiy-help"><b>Tu ne diriges pas l'aventurier : tu contrôles le donjon.</b> Clique sur une salle pour la faire pivoter. L'aventurier suit tout seul le chemin en pointillés quand tu joues le tour (bouton ou <kbd>Espace</kbd>). Clic droit ou mode trésor : poser un trésor, il ira le chercher en priorité.</p>
      </div>`;
    const $ = s => root.querySelector(s);
    const board = $(".wiy-board"), msg = $(".wiy-msg"), sel = $("select");
    let st, timer, busy = false, treasureMode = false;

    function load(name) {
      const L = LEVELS[name];
      const grid = L.grid ? L.grid.map(r => r.split(" ")) : L.chars.map(r => [...r].map(ch => CHARS[ch] || "0000"));
      st = { name, grid, rows: grid.length, cols: grid[0].length, hero: { l: L.hero[0], c: L.hero[1], lvl: 1 },
        dragons: L.dragons.map(([l, c, lvl], i) => ({ id: i, l, c, lvl })), tMax: L.treasures, tLeft: L.treasures,
        treasure: null, got: 0, bonus: false, turns: 0, rots: 0, t0: Date.now(), state: "jeu", path: [] };
      clearInterval(timer); timer = setInterval(hud, 1000);
      build(); refresh(); say("Fais pivoter les salles pour ouvrir un chemin, puis joue le tour.");
    }
    function linked(l1, c1, l2, c2) {
      const a = st.grid[l1][c1], b = st.grid[l2][c2];
      if (l1 === l2 - 1 && c1 === c2) return a[2] === "1" && b[0] === "1";
      if (l1 === l2 + 1 && c1 === c2) return a[0] === "1" && b[2] === "1";
      if (l1 === l2 && c1 === c2 - 1) return a[1] === "1" && b[3] === "1";
      if (l1 === l2 && c1 === c2 + 1) return a[3] === "1" && b[1] === "1";
      return false;
    }
    function neighbours(l, c) {
      return [[l - 1, c], [l + 1, c], [l, c - 1], [l, c + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < st.rows && b < st.cols && linked(l, c, a, b));
    }
    // parcours en largeur, comme calcule_chemin_vers_tresor et intention()
    function bfs(start) {
      const prev = new Map([[key(...start), null]]), q = [start], order = [];
      while (q.length) { const p = q.shift(); order.push(p); for (const n of neighbours(...p)) if (!prev.has(key(...n))) { prev.set(key(...n), p); q.push(n); } }
      const pathTo = t => { const out = []; let k = t; while (k) { out.unshift(k); k = prev.get(key(...k)); } return out; };
      return { prev, order, pathTo };
    }
    function intention() {
      const h = [st.hero.l, st.hero.c], r = bfs(h);
      if (st.treasure && r.prev.has(key(st.treasure.l, st.treasure.c))) return r.pathTo([st.treasure.l, st.treasure.c]);
      let best = null;
      for (const p of r.order) { const d = st.dragons.find(d => d.l === p[0] && d.c === p[1]); if (d && (!best || d.lvl >= best.d.lvl)) best = { d, p }; }
      return best ? r.pathTo(best.p) : [];
    }

    function build() {
      board.style.setProperty("--cols", st.cols); board.style.setProperty("--rows", st.rows);
      board.innerHTML = "";
      for (let l = 0; l < st.rows; l++) for (let c = 0; c < st.cols; c++) {
        const b = document.createElement("button");
        b.type = "button"; b.className = "wiy-room"; b.dataset.l = l; b.dataset.c = c;
        b.style.gridRow = l + 1; b.style.gridColumn = c + 1;
        board.appendChild(b);
      }
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "wiy-path"); svg.setAttribute("viewBox", `0 0 ${st.cols} ${st.rows}`); svg.setAttribute("preserveAspectRatio", "none");
      board.appendChild(svg);
      const mk = (cls, src, alt) => { const i = document.createElement("img"); i.className = cls; i.src = base + src; i.alt = alt; i.draggable = false; board.appendChild(i); return i; };
      st.heroEl = mk("wiy-hero wiy-piece", "aventurier.png", "Aventurier");
      st.dragons.forEach(d => { d.el = mk("wiy-dragon wiy-piece", "dragon.png", "Dragon niveau " + d.lvl); d.badge = document.createElement("span"); d.badge.className = "wiy-badge"; board.appendChild(d.badge); });
      st.tEl = document.createElement("span"); st.tEl.className = "wiy-treasure wiy-piece"; st.tEl.textContent = "💰"; board.appendChild(st.tEl);
      st.hBadge = document.createElement("span"); st.hBadge.className = "wiy-badge hero"; board.appendChild(st.hBadge);
    }
    const place = (el, l, c) => { el.style.left = (c / st.cols * 100) + "%"; el.style.top = (l / st.rows * 100) + "%"; el.style.width = (100 / st.cols) + "%"; el.style.height = (100 / st.rows) + "%"; };
    function refresh() {
      board.querySelectorAll(".wiy-room").forEach(b => {
        const code = st.grid[b.dataset.l][b.dataset.c];
        b.style.backgroundImage = `url("${base}salles/salle_${code}.png")`;
        b.setAttribute("aria-label", `Salle ligne ${+b.dataset.l + 1}, colonne ${+b.dataset.c + 1}`);
      });
      place(st.heroEl, st.hero.l, st.hero.c); place(st.hBadge, st.hero.l, st.hero.c); st.hBadge.textContent = "Niv " + st.hero.lvl;
      st.dragons.forEach(d => { place(d.el, d.l, d.c); place(d.badge, d.l, d.c); d.badge.textContent = "Niv " + d.lvl; });
      st.tEl.hidden = !st.treasure; if (st.treasure) place(st.tEl, st.treasure.l, st.treasure.c);
      st.path = st.state === "jeu" ? intention() : [];
      const svg = board.querySelector(".wiy-path");
      svg.innerHTML = st.path.length > 1 ? `<polyline points="${st.path.map(([l, c]) => (c + .5) + "," + (l + .5)).join(" ")}" />` : "";
      hud();
    }
    function hud() {
      if (!st) return;
      const s = Math.floor((Date.now() - st.t0) / 1000);
      const set = (k, v) => root.querySelector(`[data-k="${k}"]`).textContent = v;
      set("lvl", "Aventurier niv. " + st.hero.lvl); set("turns", st.turns + " tours");
      set("tres", "Trésors " + st.tLeft + "/" + st.tMax); set("time", Math.floor(s / 60) + "m" + String(s % 60).padStart(2, "0") + "s");
    }
    const say = t => { msg.textContent = t; };
    const score = win => {
      const s = Math.floor((Date.now() - st.t0) / 1000);
      let v = 1000 - st.turns * 10 - st.rots * 5 - s * 2 + st.got * 100;
      if (win) { v += 500; if (s < 60) v += 200; if (st.turns < 10) v += 150; }
      return Math.max(0, v);
    };

    function rotate(l, c) {
      if (busy || st.state !== "jeu") return;
      st.grid[l][c] = rot(st.grid[l][c]); st.rots++;
      const b = board.querySelector(`.wiy-room[data-l="${l}"][data-c="${c}"]`);
      b.classList.remove("spin"); void b.offsetWidth; b.classList.add("spin");
      refresh();
      if (!st.path.length) say(st.treasure ? "Trésor inaccessible : pivote les salles." : "Aucun dragon accessible pour l'instant : continue de pivoter.");
      else say("Chemin trouvé : " + (st.path.length - 1) + " salle(s). Appuie sur Espace pour jouer le tour.");
    }
    function putTreasure(l, c) {
      if (busy || st.state !== "jeu") return;
      if (st.tLeft <= 0) return say("Plus de trésors disponibles.");
      if (st.treasure) return say("Il y a déjà un trésor sur le plateau : attends que l'aventurier le récupère.");
      if ((st.hero.l === l && st.hero.c === c) || st.dragons.some(d => d.l === l && d.c === c)) return say("Cette salle est occupée par un personnage.");
      st.treasure = { l, c }; st.tLeft--; refresh();
      say(st.path.length ? "Trésor posé : l'aventurier ira le chercher en priorité." : "Trésor posé, mais inaccessible : pivote les salles.");
    }
    const wait = ms => new Promise(r => setTimeout(r, ms));
    async function playTurn() {
      if (busy || st.state !== "jeu") return;
      const path = st.path.slice(1);
      if (!path.length) return say("L'aventurier n'a nulle part où aller : ouvre-lui un chemin.");
      busy = true; st.turns++;
      let result = "continue";
      for (const [l, c] of path) {
        st.hero.l = l; st.hero.c = c; place(st.heroEl, l, c); place(st.hBadge, l, c);
        await wait(230);
        if (st.treasure && st.treasure.l === l && st.treasure.c === c) {
          st.treasure = null; st.got++; result = "tresor";
          if (st.tLeft === 0 && st.tMax > 0 && !st.bonus) { st.bonus = true; st.hero.lvl++; say("Bonus trésors : tous les trésors récupérés, +1 niveau !"); }
          else say("Trésor récupéré ! Tu peux en poser un autre.");
          break;
        }
        const d = st.dragons.find(d => d.l === l && d.c === c);
        if (d) {
          if (st.hero.lvl >= d.lvl) {
            st.hero.lvl++; st.dragons = st.dragons.filter(x => x !== d); d.el.remove(); d.badge.remove();
            say("Dragon de niveau " + d.lvl + " vaincu ! L'aventurier passe niveau " + st.hero.lvl + ".");
            if (!st.dragons.length) { result = "victoire"; break; }
          } else { result = "defaite"; say("L'aventurier (niv. " + st.hero.lvl + ") affronte un dragon de niveau " + d.lvl + " et perd…"); break; }
        }
      }
      if (result === "continue") {                    // les dragons bougent au hasard (deplace_dragons_aleatoire)
        for (const d of [...st.dragons]) {
          const opts = neighbours(d.l, d.c);
          if (!opts.length) continue;
          const [l, c] = opts[Math.floor(Math.random() * opts.length)];
          d.l = l; d.c = c;
          if (l === st.hero.l && c === st.hero.c) {
            if (st.hero.lvl >= d.lvl) { st.hero.lvl++; st.dragons = st.dragons.filter(x => x !== d); d.el.remove(); d.badge.remove(); if (!st.dragons.length) { result = "victoire"; break; } }
            else { result = "defaite"; say("Un dragon de niveau " + d.lvl + " a rattrapé l'aventurier…"); break; }
          }
        }
        if (result === "continue") say("Tour " + st.turns + " joué. Les dragons ont bougé.");
      }
      if (result === "victoire") { st.state = "victoire"; root.dispatchEvent(new CustomEvent("wiy:win", { bubbles: true })); say("Victoire ! Tous les dragons sont vaincus. Score : " + score(true) + " points."); }
      if (result === "defaite") st.state = "defaite";
      busy = false; refresh();
      root.querySelector(".wiy").dataset.state = st.state;
    }

    board.addEventListener("click", e => { const b = e.target.closest(".wiy-room"); if (!b) return; (treasureMode ? putTreasure : rotate)(+b.dataset.l, +b.dataset.c); if (treasureMode) setMode(false); });
    board.addEventListener("contextmenu", e => { const b = e.target.closest(".wiy-room"); if (!b) return; e.preventDefault(); putTreasure(+b.dataset.l, +b.dataset.c); });
    const setMode = on => { treasureMode = on; root.querySelector('[data-a="mode"]').setAttribute("aria-pressed", on); if (on) say("Touche une salle pour y poser un trésor."); };
    root.querySelector(".wiy-actions").addEventListener("click", e => {
      const a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "play") playTurn();
      if (a.dataset.a === "mode") setMode(!treasureMode);
      if (a.dataset.a === "reset") { root.querySelector(".wiy").dataset.state = "jeu"; load(sel.value); }
    });
    // Espace et R marchent dès que le plateau est à l'écran, sans avoir à cliquer dessus avant
    const onKey = e => {
      if (!root.isConnected || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.closest && e.target.closest("input,select,textarea,a,button:not(.wiy-room)")) return;
      const r = board.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
      if (e.code === "Space") { e.preventDefault(); playTurn(); }
      if (e.key === "r" || e.key === "R") { e.preventDefault(); root.querySelector(".wiy").dataset.state = "jeu"; load(sel.value); }
    };
    document.addEventListener("keydown", onKey);
    sel.addEventListener("change", () => { root.querySelector(".wiy").dataset.state = "jeu"; load(sel.value); });
    load("Facile");
    return { destroy() { clearInterval(timer); document.removeEventListener("keydown", onKey); root.innerHTML = ""; } };
  }
  window.WallIsYou = { mount };
})();
